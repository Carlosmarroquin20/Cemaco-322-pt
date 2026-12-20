namespace Cemaco.Application.Productos;

/// <summary>
/// Los valores de <c>?filtro=</c>. Son textos y no un enum porque ASP.NET aceptaría también números, exigiría la
/// mayúscula inicial y rechazaría el valor vacío.
/// </summary>
public static class FiltroDelPanel
{
    public const string Todos = "";
    public const string Publicados = "publicados";
    public const string StockBajo = "stockBajo";
    public const string SinImagen = "sinImagen";
}
