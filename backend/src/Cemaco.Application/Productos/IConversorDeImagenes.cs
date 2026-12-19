using System.ComponentModel.DataAnnotations;

namespace Cemaco.Application.Productos;

public interface IConversorDeImagenes
{
    /// <summary>Crea imágenes nuevas a partir de un archivo en el que no se confía.</summary>
    /// <exception cref="ValidationException">No es una imagen aceptada, está dañada o es demasiado grande.</exception>
    Task<ImagenConvertida> ConvertirAsync(byte[] original, CancellationToken cancelacion);
}
