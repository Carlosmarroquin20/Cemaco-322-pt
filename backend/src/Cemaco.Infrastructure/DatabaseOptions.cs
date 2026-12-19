using System.ComponentModel.DataAnnotations;

namespace Cemaco.Infrastructure;

internal sealed class DatabaseOptions
{
    [Required(ErrorMessage = "Falta la variable de entorno Database__ConnectionString.")]
    public string ConnectionString { get; init; } = "";
}
