using System.ComponentModel.DataAnnotations;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Cemaco.Application.Carrito;
using Cemaco.Application.Pedidos;
using Cemaco.Application.Tarjetas;
using Cemaco.Domain;
using Cemaco.Infrastructure;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using static Cemaco.Tests.ClienteDeLaTienda;

namespace Cemaco.Tests;

[Collection<ColeccionConBase>]
public class PedidosTests(ApiConBase api)
{
    private const string Ruta = "/api/cuenta/pedidos";

    private static readonly DatosDeEntrega _aDomicilio = new("Ana López", "55551234", "5a calle 1-23, zona 1", null);
    private static readonly DatosDeEntrega _enTienda = new("Ana López", "55551234", null, "Plaza Cemaco");

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Pagar_a_domicilio_cobra_descuenta_y_guarda_el_pedido()
    {
        var (cliente, tarjeta) = await CrearClienteAsync();
        var olla = await api.CrearProductoAsync(inventario: 10, precio: 100.50m, nombre: "Olla");
        var vaso = await api.CrearProductoAsync(inventario: 6, precio: 10m, nombre: "Vaso");

        var pedido = await PagarBienAsync(cliente, new PedidoNuevo(
            Guid.NewGuid(), [new(olla.Id, 3), new(vaso.Id, 6)], _aDomicilio, tarjeta, 396.50m));

        Assert.Equal(35m, pedido.CostoDeEnvio);
        Assert.Equal(396.50m, pedido.Total);
        Assert.Equal(("Ana López", "55551234", "5a calle 1-23, zona 1", null),
            (pedido.Recibe, pedido.Telefono, pedido.Direccion, pedido.Tienda));
        Assert.Equal(tarjeta.Numero[^4..], pedido.UltimosCuatro);
        Assert.Equal(
            [new(olla.Id, "Olla", 100.50m, 3), new(vaso.Id, "Vaso", 10m, 6)],
            pedido.Lineas.OrderBy(linea => linea.Nombre));
        Assert.Equal(9_603.50m, await LeerSaldoAsync(cliente));
        Assert.Equal((7, 0), (await LeerInventarioAsync(olla), await LeerInventarioAsync(vaso)));
        var guardado = await cliente.GetFromJsonAsync<PedidoDelCliente>($"{Ruta}/{pedido.Id}", Cancelacion);
        Assert.Equal((pedido.Numero, pedido.Total, 2), (guardado!.Numero, guardado.Total, guardado.Lineas.Count));
    }

    [Fact]
    public async Task Recoger_en_tienda_no_cuesta()
    {
        var (cliente, tarjeta) = await CrearClienteAsync();
        var producto = await api.CrearProductoAsync(precio: 20m);

        var pedido = await PagarBienAsync(cliente, new(Guid.NewGuid(), [new(producto.Id, 1)], _enTienda, tarjeta, 20m));

        Assert.Equal((0m, 20m, "Plaza Cemaco", null), (pedido.CostoDeEnvio, pedido.Total, pedido.Tienda, pedido.Direccion));
    }

    [Fact]
    public async Task Pagar_dos_veces_a_la_vez_cobra_una_sola()
    {
        var (cliente, tarjeta) = await CrearClienteAsync();
        var producto = await api.CrearProductoAsync(inventario: 10, precio: 100m);
        var nuevo = new PedidoNuevo(Guid.NewGuid(), [new(producto.Id, 2)], _enTienda, tarjeta, 200m);

        var pedidos = await AlMismoTiempoAsync(
            tarjeta, () => PagarBienAsync(cliente, nuevo), () => PagarBienAsync(cliente, nuevo));

        Assert.Single(pedidos.Select(pedido => pedido.Id).Distinct());
        Assert.Equal(9_800m, await LeerSaldoAsync(cliente));
        Assert.Equal(8, await LeerInventarioAsync(producto));
    }

    [Fact]
    public async Task Dos_clientes_no_pueden_llevarse_las_mismas_unidades()
    {
        var producto = await api.CrearProductoAsync(inventario: 9, precio: 10m);
        var clientes = await Task.WhenAll(CrearClienteAsync(), CrearClienteAsync());

        var respuestas = await Task.WhenAll(clientes.Select(c => PagarAsync(
            c.Cliente, new(Guid.NewGuid(), [new(producto.Id, 9)], _enTienda, c.Tarjeta, 90m))));

        Assert.Equal([HttpStatusCode.OK, HttpStatusCode.Conflict], respuestas.Select(r => r.StatusCode).Order());
        Assert.Equal(0, await LeerInventarioAsync(producto));
    }

    [Fact]
    public async Task Compras_cruzadas_no_se_quedan_esperando_una_a_la_otra()
    {
        var uno = await api.CrearProductoAsync(inventario: 100, precio: 10m);
        var otro = await api.CrearProductoAsync(inventario: 100, precio: 10m);
        var clientes = await Task.WhenAll(Enumerable.Range(0, 6).Select(_ => CrearClienteAsync()));

        await Task.WhenAll(clientes.Select((c, i) => PagarBienAsync(c.Cliente, new(
            Guid.NewGuid(),
            i % 2 == 0 ? [new(uno.Id, 1), new(otro.Id, 1)] : [new(otro.Id, 1), new(uno.Id, 1)],
            _enTienda,
            c.Tarjeta,
            20m))));

        Assert.Equal((94, 94), (await LeerInventarioAsync(uno), await LeerInventarioAsync(otro)));
    }

    [Fact]
    public async Task Solo_acepta_la_tarjeta_del_cliente()
    {
        var (cliente, tarjeta) = await CrearClienteAsync();
        var (_, ajena) = await CrearClienteAsync();
        var producto = await api.CrearProductoAsync(precio: 10m);
        var otroCvv = tarjeta.Cvv == "000" ? "001" : "000";

        DatosDeTarjeta[] rechazadas =
        [
            ajena,
            tarjeta with { Numero = "4242424242424242" },
            tarjeta with { Cvv = otroCvv },
            tarjeta with { Vence = "01/30" },
        ];
        foreach (var rechazada in rechazadas)
        {
            var respuesta = await PagarAsync(
                cliente, new(Guid.NewGuid(), [new(producto.Id, 1)], _enTienda, rechazada, 10m));

            Assert.Equal(HttpStatusCode.PaymentRequired, respuesta.StatusCode);
            Assert.DoesNotContain(rechazada.Numero, await respuesta.Content.ReadAsStringAsync(Cancelacion));
        }

        await ExigirQueNoSeCobroAsync(cliente, producto);
    }

    [Fact]
    public async Task No_cobra_mas_que_el_saldo()
    {
        var (cliente, tarjeta) = await CrearClienteAsync();
        var producto = await api.CrearProductoAsync(precio: 5_000.01m);

        var respuesta = await PagarAsync(
            cliente, new(Guid.NewGuid(), [new(producto.Id, 2)], _enTienda, tarjeta, 10_000.02m));

        Assert.Equal(HttpStatusCode.PaymentRequired, respuesta.StatusCode);
        await ExigirQueNoSeCobroAsync(cliente, producto);
    }

    [Fact]
    public async Task No_cobra_si_el_total_ya_no_es_el_que_vio_el_cliente()
    {
        var (cliente, tarjeta) = await CrearClienteAsync();
        var producto = await api.CrearProductoAsync(precio: 100m);

        var respuesta = await PagarAsync(cliente, new(Guid.NewGuid(), [new(producto.Id, 1)], _enTienda, tarjeta, 1m));

        Assert.Equal(HttpStatusCode.Conflict, respuesta.StatusCode);
        await ExigirQueNoSeCobroAsync(cliente, producto);
    }

    [Fact]
    public async Task No_cobra_nada_si_falta_uno_de_los_productos()
    {
        var (cliente, tarjeta) = await CrearClienteAsync();
        var disponible = await api.CrearProductoAsync(precio: 10m);
        Producto[] faltantes =
        [
            await api.CrearProductoAsync(inventario: 5, precio: 10m),
            await api.CrearProductoAsync(eliminado: true, precio: 10m),
            await api.CrearProductoAsync(conImagen: false, precio: 10m),
        ];

        foreach (var faltante in faltantes)
        {
            var respuesta = await PagarAsync(cliente, new(
                Guid.NewGuid(), [new(disponible.Id, 1), new(faltante.Id, 1)], _enTienda, tarjeta, 20m));

            Assert.Equal(HttpStatusCode.Conflict, respuesta.StatusCode);
        }

        // Este sí está en venta, pero no hay tantas unidades.
        var insuficiente = await PagarAsync(
            cliente, new(Guid.NewGuid(), [new(disponible.Id, 7)], _enTienda, tarjeta, 70m));

        Assert.Equal(HttpStatusCode.Conflict, insuficiente.StatusCode);
        await ExigirQueNoSeCobroAsync(cliente, disponible);
    }

    [Fact]
    public async Task Un_cliente_no_ve_los_pedidos_de_otro_ni_se_ven_sin_sesion()
    {
        var (cliente, tarjeta) = await CrearClienteAsync();
        var (otro, _) = await CrearClienteAsync();
        var producto = await api.CrearProductoAsync(precio: 10m);
        var nuevo = new PedidoNuevo(Guid.NewGuid(), [new(producto.Id, 1)], _enTienda, tarjeta, 10m);
        var pedido = await PagarBienAsync(cliente, nuevo);

        Assert.Equal(HttpStatusCode.NotFound, (await otro.GetAsync($"{Ruta}/{pedido.Id}", Cancelacion)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized,
            (await api.CrearVisitante().GetAsync($"{Ruta}/{pedido.Id}", Cancelacion)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await PagarAsync(api.CrearVisitante(), nuevo)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await cliente.PostAsJsonAsync(Ruta, nuevo, Cancelacion)).StatusCode);
    }

    [Theory]
    [InlineData("", "123", "x", null, "entrega.recibe", "entrega.telefono")]
    [InlineData("Ana", "55551234", null, null, "entrega.direccion")]
    [InlineData("Ana", "55551234", "   ", null, "entrega.direccion")]
    [InlineData("Ana", "55551234", "5a calle", "Zona 4", "entrega.direccion")]
    [InlineData("Ana", "55551234", null, "Una que no existe", "entrega.tienda")]
    [InlineData("A\0", "55551234", "a\0", null, "entrega.direccion", "entrega.recibe")]
    public async Task Valida_los_datos_de_entrega(
        string recibe, string telefono, string? direccion, string? tienda, params string[] campos)
    {
        var (cliente, tarjeta) = await CrearClienteAsync();

        var errores = await LeerErroresAsync(await PagarAsync(cliente, new(
            Guid.NewGuid(), [new(Guid.NewGuid(), 1)], new(recibe, telefono, direccion, tienda), tarjeta, 1m)));

        Assert.Equal(campos, errores);
    }

    [Fact]
    public void El_pedido_se_protege_solo_si_recibe_entrega_invalida_o_sin_lineas()
    {
        var linea = new LineaDePedido(Guid.NewGuid(), "Olla", 100m, 1);
        var entregaInvalida = new DatosDeEntrega("", "123", null, null);

        Assert.Throws<ValidationException>(() =>
            new Pedido(Guid.NewGuid(), Guid.NewGuid(), entregaInvalida, [linea], "0007", DateTimeOffset.UtcNow));
        Assert.Throws<ValidationException>(() =>
            new Pedido(Guid.NewGuid(), Guid.NewGuid(), _enTienda, [], "0007", DateTimeOffset.UtcNow));
    }

    [Fact]
    public async Task Valida_la_tarjeta_y_la_lista_de_productos()
    {
        var (cliente, _) = await CrearClienteAsync();

        var errores = await LeerErroresAsync(await PagarAsync(
            cliente, new(Guid.NewGuid(), [], _enTienda, new("9322", "13/30", "12a"), 1m)));
        var conNulo = await cliente.EnviarConTokenAsync(HttpMethod.Post, Ruta, new
        {
            intento = Guid.NewGuid(),
            lineas = new LineaDeCarrito?[] { null },
            entrega = _enTienda,
            tarjeta = new DatosDeTarjeta("9322000000000007", "12/30", "123"),
            total = 1m,
        });

        Assert.Equal(["lineas", "tarjeta.cvv", "tarjeta.numero", "tarjeta.vence"], errores);
        Assert.NotEqual(HttpStatusCode.InternalServerError, conNulo.StatusCode);
    }

    [Fact]
    public async Task Las_opciones_de_entrega_son_publicas()
    {
        var opciones = await api.CreateClient().GetFromJsonAsync<OpcionesDeEntrega>("/api/entregas", Cancelacion);

        Assert.Equal(35m, opciones!.CostoADomicilio);
        Assert.Equal(Tienda.Todas, opciones.Tiendas);
    }

    private async Task<(HttpClient Cliente, DatosDeTarjeta Tarjeta)> CrearClienteAsync()
    {
        var cliente = api.CrearVisitante();
        await cliente.CrearCuentaAsync(CorreoNuevo());
        var respuesta = await cliente.EnviarConTokenAsync(
            HttpMethod.Post, "/api/cuenta/tarjeta/datos", new { contrasena = Contrasena });
        return (cliente, (await respuesta.Content.ReadFromJsonAsync<DatosDeTarjeta>(Cancelacion))!);
    }

    /// <summary>
    /// Retiene la tarjeta hasta que las dos acciones estén a medias. Si solo se enviaran juntas, una podría terminar
    /// antes de que la otra empiece y la prueba no comprobaría nada.
    /// </summary>
    private async Task<PedidoDelCliente[]> AlMismoTiempoAsync(
        DatosDeTarjeta tarjeta, params Func<Task<PedidoDelCliente>>[] acciones)
    {
        using var scope = api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CemacoDbContext>();
        await using var retencion = await db.Database.BeginTransactionAsync(Cancelacion);
        var ultimosCuatro = tarjeta.Numero[^4..];
        await db.Database.ExecuteSqlAsync(
            $"""SELECT 1 FROM "Tarjetas" WHERE "UltimosCuatro" = {ultimosCuatro} FOR UPDATE""", Cancelacion);

        var enCurso = Task.WhenAll(acciones.Select(accion => accion()));
        // Desde otra conexión: dentro de una transacción, PostgreSQL repite siempre la primera respuesta.
        using var otroScope = api.Services.CreateScope();
        var esperando = otroScope.ServiceProvider.GetRequiredService<CemacoDbContext>().Database
            .SqlQuery<int>($"SELECT count(*)::int AS \"Value\" FROM pg_stat_activity WHERE wait_event_type = 'Lock'");
        using var limite = CancellationTokenSource.CreateLinkedTokenSource(Cancelacion);
        limite.CancelAfter(TimeSpan.FromSeconds(20));
        while (await esperando.SingleAsync(limite.Token) < acciones.Length)
        {
            await Task.Delay(20, limite.Token);
        }

        await retencion.RollbackAsync(Cancelacion);
        return await enCurso;
    }

    private static Task<HttpResponseMessage> PagarAsync(HttpClient cliente, PedidoNuevo pedido) =>
        cliente.EnviarConTokenAsync(HttpMethod.Post, Ruta, pedido);

    private static async Task<PedidoDelCliente> PagarBienAsync(HttpClient cliente, PedidoNuevo pedido)
    {
        var respuesta = await PagarAsync(cliente, pedido);
        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        return (await respuesta.Content.ReadFromJsonAsync<PedidoDelCliente>(Cancelacion))!;
    }

    private static async Task<IEnumerable<string>> LeerErroresAsync(HttpResponseMessage respuesta)
    {
        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
        var cuerpo = await respuesta.Content.ReadFromJsonAsync<HttpValidationProblemDetails>(Cancelacion);
        return cuerpo!.Errors.Keys.Order(StringComparer.Ordinal);
    }

    private static async Task<decimal> LeerSaldoAsync(HttpClient cliente) =>
        (await cliente.GetFromJsonAsync<JsonElement>("/api/cuenta/tarjeta", Cancelacion)).GetProperty("saldo").GetDecimal();

    private async Task<int> LeerInventarioAsync(Producto producto)
    {
        using var scope = api.Services.CreateScope();
        return await scope.ServiceProvider.GetRequiredService<CemacoDbContext>().Productos
            .Where(p => p.Id == producto.Id).Select(p => p.Inventario).SingleAsync(Cancelacion);
    }

    private async Task ExigirQueNoSeCobroAsync(HttpClient cliente, Producto producto)
    {
        Assert.Equal(Tarjeta.SaldoInicial, await LeerSaldoAsync(cliente));
        Assert.Equal(producto.Inventario, await LeerInventarioAsync(producto));
    }
}
