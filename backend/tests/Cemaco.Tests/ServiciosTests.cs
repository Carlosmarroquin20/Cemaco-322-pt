using System.Net;
using System.Net.Http.Json;
using Cemaco.Application.Servicios;
using Cemaco.Domain;

namespace Cemaco.Tests;

[Collection<ColeccionConBase>]
public class ServiciosTests(ApiConBase api)
{
    private const string Ruta = "/api/servicios";

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData("envios", "Envíos y retiro en tienda")]
    [InlineData("garantia", "Garantía")]
    [InlineData("devoluciones", "Devoluciones")]
    [InlineData("tiendas", "Tiendas")]
    public async Task Cualquiera_puede_leer_cada_pagina(string id, string titulo)
    {
        var pagina = await LeerAsync(id);

        Assert.Equal(titulo, pagina.Titulo);
        Assert.NotEmpty(pagina.Secciones);
    }

    [Fact]
    public async Task El_envio_y_las_tiendas_son_los_mismos_que_se_usan_al_pagar()
    {
        var envios = await LeerAsync("envios");
        var tiendas = await LeerAsync("tiendas");

        Assert.Contains($"Q{Pedido.CostoADomicilio:0.##} ", envios.Secciones[0].Texto);
        Assert.Equal(
            Tienda.Todas, tiendas.Secciones.Select(seccion => new Tienda(seccion.Titulo, seccion.Texto)));
    }

    [Fact]
    public async Task Una_pagina_que_no_existe_responde_404()
    {
        var respuesta = await api.CreateClient().GetAsync($"{Ruta}/otra", Cancelacion);

        Assert.Equal(HttpStatusCode.NotFound, respuesta.StatusCode);
    }

    private async Task<PaginaDeServicio> LeerAsync(string id) =>
        (await api.CreateClient().GetFromJsonAsync<PaginaDeServicio>($"{Ruta}/{id}", Cancelacion))!;
}
