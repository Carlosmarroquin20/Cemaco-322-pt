using System.ComponentModel.DataAnnotations;

namespace Cemaco.Application.Productos;

public interface IConversorDeImagenes
{
    /// <summary>Crea una imagen WebP nueva a partir de un archivo en el que no se confía.</summary>
    /// <exception cref="ValidationException">No es una imagen aceptada, está dañada o es demasiado grande.</exception>
    Task<byte[]> ConvertirAsync(byte[] original, CancellationToken cancelacion);
}
