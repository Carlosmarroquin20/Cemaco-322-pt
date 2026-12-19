namespace Cemaco.Application;

public sealed record Pagina<T>(IReadOnlyList<T> Elementos, int Numero, int Total)
{
    public const int Tamano = 20;

    /// <summary>Cuántas hay. Se calcula aquí para que el frontend no repita el tamaño.</summary>
    public int Paginas => (Total + Tamano - 1) / Tamano;
}
