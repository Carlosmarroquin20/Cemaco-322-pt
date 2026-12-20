using System.ComponentModel.DataAnnotations;

namespace Cemaco.Domain;

/// <summary>Agrupa productos. El personal las administra desde el panel.</summary>
public sealed class Categoria
{
    public Categoria(DatosDeCategoria datos) => Actualizar(datos);

    // Lo usa EF Core al leer de la base.
    private Categoria()
    {
    }

    public Guid Id { get; private init; } = Guid.CreateVersion7();

    public string Nombre { get; private set; } = "";

    public void Actualizar(DatosDeCategoria datos)
    {
        Validator.ValidateObject(datos, new ValidationContext(datos), validateAllProperties: true);
        Nombre = datos.Nombre.Trim();
    }
}
