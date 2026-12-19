namespace Cemaco.Application;

public sealed record Pagina<T>(IReadOnlyList<T> Elementos, int Numero, int Total)
{
    public const int Tamano = 20;
}
