using System.Net;
using System.Net.Http.Json;
using Cemaco.Application;
using Cemaco.Application.Pedidos;
using Cemaco.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.DependencyInjection;
using static Cemaco.Domain.EstadoDePedido;
using static Cemaco.Tests.ComprasDePrueba;

namespace Cemaco.Tests;

[Collection<ColeccionConBase>]
public class SeguimientoTests(ApiConBase api)
{
    private const string Panel = "/api/panel/pedidos";

    private static readonly DatosDeEntrega _aDomicilio = new("Ana López", "55551234", "5a calle 1-23, zona 1", null);
    private static readonly DatosDeEntrega _enTienda = new("Ana López", "55551234", null, "Plaza Cemaco");

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData(true, EnCamino)]
    [InlineData(false, ListoParaRecoger)]
    public async Task Un_colaborador_lo_avanza_hasta_entregarlo_y_el_cliente_ve_cada_paso(
        bool aDomicilio, EstadoDePedido tercero)
    {
        var (cliente, pedido) = await ComprarAsync(aDomicilio ? _aDomicilio : _enTienda);
        var colaborador = await EntrarAlPanelAsync(ApiConBase.CorreoColaborador);
        EstadoDePedido[] recorrido = [Recibido, Preparando, tercero, Entregado];
        Assert.Equal(recorrido, pedido.Pasos.Select(paso => paso.Estado));

        for (var paso = 1; paso < recorrido.Length; paso++)
        {
            Assert.Equal(recorrido[paso], (await LeerDelPanelAsync(colaborador, pedido.Id)).Siguiente);

            Assert.Equal(HttpStatusCode.OK, (await AvanzarAsync(colaborador, pedido.Id, recorrido[paso])).StatusCode);

            var visto = await LeerDelClienteAsync(cliente, pedido.Id);
            Assert.Equal(recorrido[paso], visto.Estado);
            Assert.Equal(recorrido, visto.Pasos.Select(p => p.Estado));
            Assert.Equal(paso + 1, visto.Pasos.Count(p => p.Fecha is not null));
        }

        var final = await LeerDelPanelAsync(colaborador, pedido.Id);
        Assert.Null(final.Siguiente);
        Assert.Equal(
            [null, ApiConBase.CorreoColaborador, ApiConBase.CorreoColaborador, ApiConBase.CorreoColaborador],
            final.Cambios.Select(cambio => cambio.Responsable));
        Assert.All(final.Cambios, cambio => Assert.InRange(
            cambio.Fecha, DateTimeOffset.UtcNow.AddMinutes(-5), DateTimeOffset.UtcNow.AddMinutes(1)));
    }

    [Theory]
    [InlineData(Recibido)]
    [InlineData(EnCamino)]
    [InlineData(ListoParaRecoger)]
    [InlineData(Entregado)]
    [InlineData(Cancelado)]
    public async Task No_se_salta_pasos_ni_se_cancela_por_la_ruta_de_avanzar(EstadoDePedido estado)
    {
        var (_, pedido) = await ComprarAsync(_aDomicilio);
        var administrador = await EntrarAlPanelAsync(ApiConBase.CorreoAdministrador);

        var respuesta = await AvanzarAsync(administrador, pedido.Id, estado);

        Assert.Equal(HttpStatusCode.Conflict, respuesta.StatusCode);
        Assert.Equal(Recibido, (await LeerDelPanelAsync(administrador, pedido.Id)).Estado);
    }

    [Fact]
    public async Task Si_dos_personas_lo_avanzan_a_la_vez_solo_cambia_un_paso()
    {
        var (_, pedido) = await ComprarAsync(_aDomicilio);
        var administrador = await EntrarAlPanelAsync(ApiConBase.CorreoAdministrador);
        var colaborador = await EntrarAlPanelAsync(ApiConBase.CorreoColaborador);

        var respuestas = await AlMismoTiempoAsync(
            pedido.Id,
            () => AvanzarAsync(administrador, pedido.Id, Preparando),
            () => AvanzarAsync(colaborador, pedido.Id, Preparando));

        Assert.Equal([HttpStatusCode.OK, HttpStatusCode.Conflict], respuestas.Order());
        var final = await LeerDelPanelAsync(administrador, pedido.Id);
        Assert.Equal((Preparando, 2), (final.Estado, final.Cambios.Count));
    }

    [Fact]
    public async Task Cancelar_devuelve_el_saldo_y_el_inventario_una_sola_vez()
    {
        var olla = await api.CrearProductoAsync(inventario: 10, precio: 100m);
        var eliminado = await api.CrearProductoAsync(inventario: 10, precio: 50m);
        var (cliente, tarjeta) = await api.CrearClienteAsync();
        var pedido = await PagarBienAsync(
            cliente, new(Guid.NewGuid(), [new(olla.Id, 3), new(eliminado.Id, 1)], _aDomicilio, tarjeta, 385m));
        var administrador = await EntrarAlPanelAsync(ApiConBase.CorreoAdministrador);
        await administrador.EnviarConTokenAsync(HttpMethod.Delete, $"/api/panel/productos/{eliminado.Id}");
        Assert.Equal((9_615m, 7), (await LeerSaldoAsync(cliente), await api.LeerInventarioAsync(olla)));

        var respuestas = await AlMismoTiempoAsync(
            pedido.Id,
            () => CancelarAsync(administrador, pedido.Id),
            () => CancelarAsync(administrador, pedido.Id));

        Assert.Equal([HttpStatusCode.OK, HttpStatusCode.Conflict], respuestas.Order());
        Assert.Equal((10_000m, 10), (await LeerSaldoAsync(cliente), await api.LeerInventarioAsync(olla)));
        var visto = await LeerDelClienteAsync(cliente, pedido.Id);
        Assert.Equal(Cancelado, visto.Estado);
        Assert.Equal([Recibido, Cancelado], visto.Pasos.Select(paso => paso.Estado));
        var delPanel = await LeerDelPanelAsync(administrador, pedido.Id);
        Assert.Equal((null, false), (delPanel.Siguiente, delPanel.SePuedeCancelar));
        Assert.Equal(ApiConBase.CorreoAdministrador, delPanel.Cambios[^1].Responsable);
    }

    [Theory]
    [InlineData(true, false)]
    [InlineData(false, true)]
    public async Task Solo_se_cancela_mientras_los_productos_siguen_en_la_tienda(bool aDomicilio, bool sePuede)
    {
        var (cliente, pedido) = await ComprarAsync(aDomicilio ? _aDomicilio : _enTienda);
        var administrador = await EntrarAlPanelAsync(ApiConBase.CorreoAdministrador);
        await AvanzarAsync(administrador, pedido.Id, Preparando);
        await AvanzarAsync(administrador, pedido.Id, aDomicilio ? EnCamino : ListoParaRecoger);
        Assert.Equal(sePuede, (await LeerDelPanelAsync(administrador, pedido.Id)).SePuedeCancelar);

        var respuesta = await CancelarAsync(administrador, pedido.Id);

        Assert.Equal(sePuede ? HttpStatusCode.OK : HttpStatusCode.Conflict, respuesta.StatusCode);
        Assert.Equal(sePuede ? 10_000m : 10_000m - pedido.Total, await LeerSaldoAsync(cliente));
    }

    [Fact]
    public async Task Pagar_y_cancelar_a_la_vez_no_se_quedan_esperando_uno_al_otro()
    {
        var producto = await api.CrearProductoAsync(inventario: 100, precio: 10m);
        var (cliente, tarjeta) = await api.CrearClienteAsync();
        PedidoNuevo Nuevo() => new(Guid.NewGuid(), [new(producto.Id, 1)], _enTienda, tarjeta, 10m);
        var anteriores = new List<PedidoDelCliente>();
        for (var i = 0; i < 4; i++)
        {
            anteriores.Add(await PagarBienAsync(cliente, Nuevo()));
        }

        var administrador = await EntrarAlPanelAsync(ApiConBase.CorreoAdministrador);

        var respuestas = await Task.WhenAll(anteriores
            .Select(pedido => CancelarAsync(administrador, pedido.Id))
            .Concat(anteriores.Select(_ => PagarAsync(cliente, Nuevo()))));

        Assert.All(respuestas, respuesta => Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode));
        Assert.Equal((9_960m, 96), (await LeerSaldoAsync(cliente), await api.LeerInventarioAsync(producto)));
    }

    [Fact]
    public async Task Un_colaborador_no_puede_cancelar()
    {
        var (cliente, pedido) = await ComprarAsync(_aDomicilio);
        var colaborador = await EntrarAlPanelAsync(ApiConBase.CorreoColaborador);

        var respuesta = await CancelarAsync(colaborador, pedido.Id);

        Assert.Equal(HttpStatusCode.Forbidden, respuesta.StatusCode);
        Assert.Equal(Recibido, (await LeerDelClienteAsync(cliente, pedido.Id)).Estado);
    }

    [Fact]
    public async Task Un_cliente_no_entra_a_los_pedidos_del_panel_y_solo_lista_los_suyos()
    {
        var (cliente, pedido) = await ComprarAsync(_aDomicilio);
        var (otro, suyo) = await ComprarAsync(_enTienda);

        Assert.Equal(HttpStatusCode.Unauthorized, (await cliente.GetAsync(Panel, Cancelacion)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized,
            (await cliente.GetAsync($"{Panel}/{pedido.Id}", Cancelacion)).StatusCode);
        var pagina = await otro.GetFromJsonAsync<Pagina<PedidoEnLista>>(Ruta, Cancelacion);
        Assert.Equal(suyo.Id, Assert.Single(pagina!.Elementos).Id);
        Assert.Equal(1, pagina.Total);
        Assert.DoesNotContain("esponsable", await cliente.GetStringAsync($"{Ruta}/{pedido.Id}", Cancelacion));
    }

    [Fact]
    public async Task Sin_token_CSRF_no_se_avanza_ni_se_cancela()
    {
        var (cliente, pedido) = await ComprarAsync(_aDomicilio);
        var administrador = await EntrarAlPanelAsync(ApiConBase.CorreoAdministrador);

        var avance = await administrador.PutAsJsonAsync($"{Panel}/{pedido.Id}/estado", new { estado = "Preparando" }, Cancelacion);
        var cancelacion = await administrador.PostAsync($"{Panel}/{pedido.Id}/cancelacion", null, Cancelacion);

        Assert.Equal((HttpStatusCode.BadRequest, HttpStatusCode.BadRequest), (avance.StatusCode, cancelacion.StatusCode));
        Assert.Equal(Recibido, (await LeerDelClienteAsync(cliente, pedido.Id)).Estado);
    }

    [Fact]
    public async Task El_panel_lista_primero_el_mas_reciente_y_filtra_por_estado()
    {
        var (_, primero) = await ComprarAsync(_aDomicilio);
        var (_, segundo) = await ComprarAsync(_enTienda);
        var colaborador = await EntrarAlPanelAsync(ApiConBase.CorreoColaborador);
        await AvanzarAsync(colaborador, primero.Id, Preparando);

        var todos = await colaborador.GetFromJsonAsync<Pagina<PedidoEnLista>>(Panel, Cancelacion);
        var preparando = await colaborador.GetFromJsonAsync<Pagina<PedidoEnLista>>($"{Panel}?estado=Preparando", Cancelacion);

        Assert.Equal([segundo.Id, primero.Id], todos!.Elementos.Take(2).Select(pedido => pedido.Id));
        Assert.Equal(primero.Id, preparando!.Elementos[0].Id);
        Assert.All(preparando.Elementos, pedido => Assert.Equal(Preparando, pedido.Estado));
    }

    [Theory]
    [InlineData("?estado=Perdido")]
    [InlineData("?estado=99")]
    [InlineData("?pagina=0")]
    public async Task Rechaza_un_filtro_o_una_pagina_invalidos(string consulta)
    {
        var colaborador = await EntrarAlPanelAsync(ApiConBase.CorreoColaborador);

        Assert.Equal(HttpStatusCode.BadRequest, (await colaborador.GetAsync(Panel + consulta, Cancelacion)).StatusCode);
    }

    [Fact]
    public async Task Un_pedido_que_no_existe_responde_404_y_un_estado_inventado_400()
    {
        var administrador = await EntrarAlPanelAsync(ApiConBase.CorreoAdministrador);
        var id = Guid.NewGuid();

        Assert.Equal(HttpStatusCode.NotFound, (await administrador.GetAsync($"{Panel}/{id}", Cancelacion)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await AvanzarAsync(administrador, id, Preparando)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await CancelarAsync(administrador, id)).StatusCode);
        var inventado = await administrador.EnviarConTokenAsync(
            HttpMethod.Put, $"{Panel}/{id}/estado", new { estado = "Perdido" });
        Assert.Equal(HttpStatusCode.BadRequest, inventado.StatusCode);
    }

    [Fact]
    public void Al_migrar_los_pedidos_anteriores_quedan_recibidos_en_la_fecha_en_que_se_pagaron()
    {
        api.UsarComoMigraciones("pedidos", ApiConBase.Cuentas, db =>
        {
            db.GetService<IMigrator>().Migrate("AgregarIndiceDeProductosVisibles");
            db.Database.ExecuteSql($"""
                WITH cliente AS (
                    INSERT INTO "Clientes" ("Id", "EmailConfirmed", "PhoneNumberConfirmed", "TwoFactorEnabled", "LockoutEnabled", "AccessFailedCount")
                    VALUES (uuidv7(), false, false, false, true, 0) RETURNING "Id")
                INSERT INTO "Pedidos"
                    ("Id", "ClienteId", "Intento", "CreadoEn", "Recibe", "Telefono", "Tienda", "CostoDeEnvio", "Total", "UltimosCuatro")
                SELECT uuidv7(), "Id", uuidv7(), '2026-12-01T10:00:00Z', 'Ana', '55551234', 'Zona 4', 0, 10, '0007' FROM cliente
                """);

            db.Database.Migrate();

            var pedido = db.Set<Pedido>().Single();
            Assert.Equal(Recibido, pedido.Estado);
            Assert.Equal(new(Recibido, pedido.CreadoEn, null), Assert.Single(pedido.Cambios));
        });
    }

    private async Task<(HttpClient Cliente, PedidoDelCliente Pedido)> ComprarAsync(DatosDeEntrega entrega)
    {
        var producto = await api.CrearProductoAsync(precio: 10m);
        var (cliente, tarjeta) = await api.CrearClienteAsync();
        var total = entrega.Tienda is null ? 45m : 10m;
        return (cliente, await PagarBienAsync(
            cliente, new(Guid.NewGuid(), [new(producto.Id, 1)], entrega, tarjeta, total)));
    }

    private async Task<HttpClient> EntrarAlPanelAsync(string correo)
    {
        var cliente = api.CrearClienteDelPanel();
        (await cliente.EntrarAsync(correo, ApiConBase.Contrasena)).EnsureSuccessStatusCode();
        return cliente;
    }

    private static Task<HttpResponseMessage> AvanzarAsync(HttpClient cliente, Guid id, EstadoDePedido estado) =>
        cliente.EnviarConTokenAsync(HttpMethod.Put, $"{Panel}/{id}/estado", new { estado });

    private static Task<HttpResponseMessage> CancelarAsync(HttpClient cliente, Guid id) =>
        cliente.EnviarConTokenAsync(HttpMethod.Post, $"{Panel}/{id}/cancelacion");

    private static async Task<PedidoDelPanel> LeerDelPanelAsync(HttpClient cliente, Guid id) =>
        (await cliente.GetFromJsonAsync<PedidoDelPanel>($"{Panel}/{id}", Cancelacion))!;

    private static async Task<PedidoDelCliente> LeerDelClienteAsync(HttpClient cliente, Guid id) =>
        (await cliente.GetFromJsonAsync<PedidoDelCliente>($"{Ruta}/{id}", Cancelacion))!;

    /// <summary>Retiene el pedido hasta que las dos acciones lo estén esperando, para que de verdad coincidan.</summary>
    private async Task<IEnumerable<HttpStatusCode>> AlMismoTiempoAsync(
        Guid id, params Func<Task<HttpResponseMessage>>[] acciones)
    {
        var respuestas = await api.RetenerAsync(
            $"""SELECT 1 FROM "Pedidos" WHERE "Id" = {id} FOR UPDATE""", acciones);
        return respuestas.Select(respuesta => respuesta.StatusCode);
    }
}
