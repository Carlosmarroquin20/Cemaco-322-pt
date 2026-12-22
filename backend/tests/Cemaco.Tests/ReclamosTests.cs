using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Cemaco.Application;
using Cemaco.Application.Pedidos;
using Cemaco.Application.Reclamos;
using Cemaco.Domain;
using static Cemaco.Domain.EstadoDeReclamo;

namespace Cemaco.Tests;

[Collection<ColeccionConBase>]
public class ReclamosTests(ApiConBase api)
{
    private const string Panel = "/api/panel/reclamos";
    private const string DelCliente = "/api/cuenta/reclamos";
    private const string Descripcion = "La olla llegó con el asa rota.\n¿Me la pueden cambiar?";

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    [Fact]
    public async Task El_cliente_lo_abre_el_personal_lo_atiende_y_el_cliente_ve_la_respuesta()
    {
        var (cliente, pedido) = await ComprarAsync();
        var colaborador = await EntrarAlPanelAsync(ApiConBase.CorreoColaborador);
        var administrador = await EntrarAlPanelAsync(ApiConBase.CorreoAdministrador);

        var abierto = await AbrirBienAsync(cliente, pedido.Id);
        Assert.Equal((pedido.Id, pedido.Numero, Abierto), (abierto.PedidoId, abierto.NumeroDePedido, abierto.Estado));
        Assert.Equal((MotivoDeReclamo.Garantia, Descripcion), (abierto.Motivo, abierto.Descripcion));

        var enRevision = await LeerAsync(await RevisarAsync(colaborador, abierto.Id));
        Assert.Equal((EnRevision, ApiConBase.CorreoColaborador), (enRevision.Estado, enRevision.Responsable));
        Assert.Equal(EnRevision, (await VerUnicoAsync(cliente)).Estado);

        await LeerAsync(await CerrarAsync(administrador, abierto.Id, " Tráela a la tienda y la cambiamos. "));

        var visto = await VerUnicoAsync(cliente);
        Assert.Equal((abierto.Numero, Cerrado, "Tráela a la tienda y la cambiamos."), (visto.Numero, visto.Estado, visto.Respuesta));
        Assert.NotNull(visto.AtendidoEn);
        var delPanel = await colaborador.GetFromJsonAsync<ReclamoDelPanel>($"{Panel}/{abierto.Id}", Cancelacion);
        Assert.Equal((ApiConBase.CorreoAdministrador, pedido.Recibe), (delPanel!.Responsable, delPanel.Recibe));
        // El correo del personal no le llega al cliente.
        Assert.DoesNotContain("esponsable", await cliente.GetStringAsync(DelCliente, Cancelacion));
    }

    [Fact]
    public async Task Un_pedido_tiene_un_solo_reclamo_sin_cerrar_y_despues_puede_tener_otro()
    {
        var (cliente, pedido) = await ComprarAsync();
        var colaborador = await EntrarAlPanelAsync(ApiConBase.CorreoColaborador);
        var primero = await AbrirBienAsync(cliente, pedido.Id);

        Assert.Equal(HttpStatusCode.Conflict, (await AbrirAsync(cliente, pedido.Id)).StatusCode);
        await RevisarAsync(colaborador, primero.Id);
        Assert.Equal(HttpStatusCode.Conflict, (await AbrirAsync(cliente, pedido.Id)).StatusCode);
        await CerrarAsync(colaborador, primero.Id, "Listo.");
        var segundo = await AbrirBienAsync(cliente, pedido.Id);

        var lista = await cliente.GetFromJsonAsync<Pagina<ReclamoDelCliente>>(DelCliente, Cancelacion);
        Assert.Equal([segundo.Id, primero.Id], lista!.Elementos.Select(reclamo => reclamo.Id));
    }

    [Fact]
    public async Task Si_se_envia_dos_veces_a_la_vez_solo_se_abre_uno()
    {
        var (cliente, pedido) = await ComprarAsync();

        var respuestas = await api.RetenerAsync(
            $"""SELECT 1 FROM "Pedidos" WHERE "Id" = {pedido.Id} FOR UPDATE""",
            () => AbrirAsync(cliente, pedido.Id),
            () => AbrirAsync(cliente, pedido.Id));

        Assert.Equal([HttpStatusCode.OK, HttpStatusCode.Conflict], Codigos(respuestas));
        await VerUnicoAsync(cliente);
    }

    [Fact]
    public async Task Si_dos_personas_lo_cierran_a_la_vez_solo_queda_una_respuesta()
    {
        var (cliente, pedido) = await ComprarAsync();
        var reclamo = await AbrirBienAsync(cliente, pedido.Id);
        var administrador = await EntrarAlPanelAsync(ApiConBase.CorreoAdministrador);
        var colaborador = await EntrarAlPanelAsync(ApiConBase.CorreoColaborador);

        var respuestas = await api.RetenerAsync(
            $"""SELECT 1 FROM "Reclamos" WHERE "Id" = {reclamo.Id} FOR UPDATE""",
            () => CerrarAsync(administrador, reclamo.Id, "Una"),
            () => CerrarAsync(colaborador, reclamo.Id, "Otra"));

        Assert.Equal([HttpStatusCode.OK, HttpStatusCode.Conflict], Codigos(respuestas));
        var ganadora = respuestas.Single(respuesta => respuesta.IsSuccessStatusCode);
        Assert.Equal((await LeerAsync(ganadora)).Respuesta, (await VerUnicoAsync(cliente)).Respuesta);
    }

    [Fact]
    public async Task Uno_cerrado_no_se_vuelve_a_atender()
    {
        var (cliente, pedido) = await ComprarAsync();
        var reclamo = await AbrirBienAsync(cliente, pedido.Id);
        var colaborador = await EntrarAlPanelAsync(ApiConBase.CorreoColaborador);
        await RevisarAsync(colaborador, reclamo.Id);
        Assert.Equal(HttpStatusCode.Conflict, (await RevisarAsync(colaborador, reclamo.Id)).StatusCode);
        await CerrarAsync(colaborador, reclamo.Id, "Primera respuesta");

        Assert.Equal(HttpStatusCode.Conflict, (await RevisarAsync(colaborador, reclamo.Id)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await CerrarAsync(colaborador, reclamo.Id, "Otra")).StatusCode);
        Assert.Equal("Primera respuesta", (await VerUnicoAsync(cliente)).Respuesta);
    }

    [Fact]
    public async Task Cada_cliente_reclama_y_ve_solo_lo_suyo()
    {
        var (cliente, pedido) = await ComprarAsync();
        var (otro, _) = await ComprarAsync();
        var reclamo = await AbrirBienAsync(cliente, pedido.Id);

        // El de otro responde igual que uno que no existe.
        Assert.Equal(HttpStatusCode.NotFound, (await AbrirAsync(otro, pedido.Id)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await AbrirAsync(otro, Guid.NewGuid())).StatusCode);
        Assert.Empty((await otro.GetFromJsonAsync<Pagina<ReclamoDelCliente>>(DelCliente, Cancelacion))!.Elementos);
        // La sesión de cliente no sirve en el panel.
        Assert.Equal(HttpStatusCode.Unauthorized, (await cliente.GetAsync($"{Panel}/{reclamo.Id}", Cancelacion)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await api.CrearVisitante().GetAsync(DelCliente, Cancelacion)).StatusCode);
    }

    [Theory]
    [InlineData("""{ "motivo": "Garantia", "descripcion": "   " }""")]
    [InlineData("""{ "motivo": "Garantia" }""")]
    [InlineData("""{ "descripcion": "Llegó roto" }""")]
    [InlineData("""{ "motivo": "Reembolso", "descripcion": "Llegó roto" }""")]
    [InlineData("""{ "motivo": 99, "descripcion": "Llegó roto" }""")]
    [InlineData("""{ "motivo": "Otro", "descripcion": "nulo \u0000" }""")]
    public async Task Rechaza_un_reclamo_incompleto_o_invalido(string cuerpo)
    {
        var (cliente, pedido) = await ComprarAsync();

        var respuesta = await cliente.EnviarConTokenAsync(
            HttpMethod.Post, Ruta(pedido.Id), JsonDocument.Parse(cuerpo).RootElement);

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
    }

    [Fact]
    public async Task Limita_el_largo_de_los_textos_y_no_se_cierra_sin_respuesta()
    {
        var (cliente, pedido) = await ComprarAsync();
        var colaborador = await EntrarAlPanelAsync(ApiConBase.CorreoColaborador);
        var largo = new string('a', 1001);

        Assert.Equal(HttpStatusCode.BadRequest, (await AbrirAsync(cliente, pedido.Id, largo)).StatusCode);
        var reclamo = await AbrirBienAsync(cliente, pedido.Id, largo[..1000]);
        Assert.Equal(HttpStatusCode.BadRequest, (await CerrarAsync(colaborador, reclamo.Id, largo)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await CerrarAsync(colaborador, reclamo.Id, "  ")).StatusCode);

        Assert.Equal(Abierto, (await VerUnicoAsync(cliente)).Estado);
    }

    [Fact]
    public async Task Sin_token_CSRF_no_se_abre_ni_se_atiende()
    {
        var (cliente, pedido) = await ComprarAsync();
        var colaborador = await EntrarAlPanelAsync(ApiConBase.CorreoColaborador);
        var reclamo = await AbrirBienAsync(cliente, pedido.Id);

        var respuestas = new[]
        {
            await cliente.PostAsJsonAsync(Ruta(pedido.Id), new { motivo = "Otro", descripcion = "Hola" }, Cancelacion),
            await colaborador.PostAsync($"{Panel}/{reclamo.Id}/revision", null, Cancelacion),
            await colaborador.PostAsJsonAsync($"{Panel}/{reclamo.Id}/respuesta", new { respuesta = "Hola" }, Cancelacion),
        };

        Assert.All(respuestas, respuesta => Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode));
        Assert.Equal(Abierto, (await VerUnicoAsync(cliente)).Estado);
    }

    [Fact]
    public async Task El_panel_lista_primero_el_mas_reciente_y_filtra_por_estado()
    {
        var (unCliente, unPedido) = await ComprarAsync();
        var (otroCliente, otroPedido) = await ComprarAsync();
        var colaborador = await EntrarAlPanelAsync(ApiConBase.CorreoColaborador);
        var primero = await AbrirBienAsync(unCliente, unPedido.Id);
        var segundo = await AbrirBienAsync(otroCliente, otroPedido.Id);
        await RevisarAsync(colaborador, primero.Id);

        var todos = await colaborador.GetFromJsonAsync<Pagina<ReclamoDelPanel>>(Panel, Cancelacion);
        var enRevision = await colaborador.GetFromJsonAsync<Pagina<ReclamoDelPanel>>($"{Panel}?estado=EnRevision", Cancelacion);

        Assert.Equal([segundo.Id, primero.Id], todos!.Elementos.Take(2).Select(reclamo => reclamo.Id));
        Assert.Equal(primero.Id, enRevision!.Elementos[0].Id);
        Assert.All(enRevision.Elementos, reclamo => Assert.Equal(EnRevision, reclamo.Estado));
    }

    [Theory]
    [InlineData(Panel + "?estado=Perdido")]
    [InlineData(Panel + "?estado=99")]
    [InlineData(Panel + "?pagina=0")]
    public async Task Rechaza_un_filtro_o_una_pagina_invalidos(string ruta)
    {
        var colaborador = await EntrarAlPanelAsync(ApiConBase.CorreoColaborador);

        Assert.Equal(HttpStatusCode.BadRequest, (await colaborador.GetAsync(ruta, Cancelacion)).StatusCode);
    }

    [Fact]
    public async Task Uno_que_no_existe_responde_404()
    {
        var colaborador = await EntrarAlPanelAsync(ApiConBase.CorreoColaborador);
        var id = Guid.NewGuid();

        Assert.Equal(HttpStatusCode.NotFound, (await colaborador.GetAsync($"{Panel}/{id}", Cancelacion)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await RevisarAsync(colaborador, id)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await CerrarAsync(colaborador, id, "Hola")).StatusCode);
    }

    private async Task<(HttpClient Cliente, PedidoDelCliente Pedido)> ComprarAsync()
    {
        var producto = await api.CrearProductoAsync(precio: 10m);
        var (cliente, tarjeta) = await api.CrearClienteAsync();
        return (cliente, await ComprasDePrueba.PagarBienAsync(cliente, new(
            Guid.NewGuid(), [new(producto.Id, 1)], new("Ana López", "55551234", null, "Plaza Cemaco"), tarjeta, 10m)));
    }

    private async Task<HttpClient> EntrarAlPanelAsync(string correo)
    {
        var cliente = api.CrearClienteDelPanel();
        (await cliente.EntrarAsync(correo, ApiConBase.Contrasena)).EnsureSuccessStatusCode();
        return cliente;
    }

    private static string Ruta(Guid pedido) => $"{ComprasDePrueba.Ruta}/{pedido}/reclamos";

    private static Task<HttpResponseMessage> AbrirAsync(HttpClient cliente, Guid pedido, string descripcion = Descripcion) =>
        cliente.EnviarConTokenAsync(HttpMethod.Post, Ruta(pedido), new { motivo = "Garantia", descripcion });

    private static async Task<ReclamoDelCliente> AbrirBienAsync(
        HttpClient cliente, Guid pedido, string descripcion = Descripcion)
    {
        var respuesta = await AbrirAsync(cliente, pedido, descripcion);
        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        return (await respuesta.Content.ReadFromJsonAsync<ReclamoDelCliente>(Cancelacion))!;
    }

    private static Task<HttpResponseMessage> RevisarAsync(HttpClient cliente, Guid id) =>
        cliente.EnviarConTokenAsync(HttpMethod.Post, $"{Panel}/{id}/revision");

    private static Task<HttpResponseMessage> CerrarAsync(HttpClient cliente, Guid id, string respuesta) =>
        cliente.EnviarConTokenAsync(HttpMethod.Post, $"{Panel}/{id}/respuesta", new { respuesta });

    private static async Task<ReclamoDelPanel> LeerAsync(HttpResponseMessage respuesta) =>
        (await respuesta.EnsureSuccessStatusCode().Content.ReadFromJsonAsync<ReclamoDelPanel>(Cancelacion))!;

    private static async Task<ReclamoDelCliente> VerUnicoAsync(HttpClient cliente) =>
        Assert.Single((await cliente.GetFromJsonAsync<Pagina<ReclamoDelCliente>>(DelCliente, Cancelacion))!.Elementos);

    private static IEnumerable<HttpStatusCode> Codigos(IEnumerable<HttpResponseMessage> respuestas) =>
        respuestas.Select(respuesta => respuesta.StatusCode).Order();
}
