using System.ComponentModel.DataAnnotations;

namespace Cemaco.Application.Asistente;

/// <summary>La conversación vive en el navegador: cada consulta trae los últimos mensajes.</summary>
/// <param name="Mensajes"></param>
/// <param name="ProductoId">El producto que el cliente está viendo, si está en su página.</param>
public sealed record ConsultaAlAsistente(
    [Required][MinLength(1)][MaxLength(AsistenteService.MensajesMaximos)] IReadOnlyList<MensajeDelChat> Mensajes,
    Guid? ProductoId);

// El largo de cada rol se revisa en AsistenteService: las respuestas del asistente son más largas.
public sealed record MensajeDelChat(
    [Required][AllowedValues(MensajeDelChat.Cliente, MensajeDelChat.Asistente)] string Rol,
    [Required][MaxLength(AsistenteService.RespuestaMaxima)] string Texto)
{
    public const string Cliente = "cliente";
    public const string Asistente = "asistente";
}
