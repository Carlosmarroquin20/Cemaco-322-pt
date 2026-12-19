namespace Cemaco.Tests;

internal static class Repositorio
{
    public static string Raiz { get; } = BuscarRaiz();

    private static string BuscarRaiz()
    {
        var carpeta = new DirectoryInfo(AppContext.BaseDirectory);
        while (!File.Exists(Path.Combine(carpeta.FullName, "compose.yaml")))
        {
            carpeta = carpeta.Parent ?? throw new DirectoryNotFoundException("No se encontró compose.yaml.");
        }

        return carpeta.FullName;
    }
}
