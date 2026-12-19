using System.Xml.Linq;

namespace Cemaco.Tests;

// Se leen los .csproj y no los ensamblados: el compilador descarta las referencias sin usar,
// así que una dependencia prohibida pasaría inadvertida hasta que alguien la usara.
public class ArquitecturaTests
{
    [Theory]
    [InlineData("Cemaco.Domain")]
    [InlineData("Cemaco.Application", "Cemaco.Domain")]
    [InlineData("Cemaco.Infrastructure", "Cemaco.Domain", "Cemaco.Application")]
    public void Cada_capa_solo_referencia_capas_interiores(string capa, params string[] permitidas)
    {
        var referencias = LeerReferencias(capa, "ProjectReference").Select(Path.GetFileNameWithoutExtension);

        Assert.Empty(referencias.Except(permitidas));
    }

    [Theory]
    [InlineData("Cemaco.Domain")]
    [InlineData("Cemaco.Application")]
    public void Las_capas_interiores_no_dependen_de_paquetes_ni_de_frameworks(string capa)
    {
        Assert.Empty(LeerReferencias(capa, "PackageReference"));
        Assert.Empty(LeerReferencias(capa, "FrameworkReference"));
    }

    private static IEnumerable<string> LeerReferencias(string proyecto, string tipo) =>
        XDocument.Load(Path.Combine(RaizDelBackend(), "src", proyecto, $"{proyecto}.csproj"))
            .Descendants(tipo)
            .Select(referencia => referencia.Attribute("Include")!.Value);

    private static string RaizDelBackend()
    {
        var carpeta = new DirectoryInfo(AppContext.BaseDirectory);
        while (!File.Exists(Path.Combine(carpeta.FullName, "Cemaco.slnx")))
        {
            carpeta = carpeta.Parent ?? throw new DirectoryNotFoundException("No se encontró Cemaco.slnx.");
        }

        return carpeta.FullName;
    }
}
