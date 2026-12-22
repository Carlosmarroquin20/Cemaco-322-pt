using System.Text.Json.Serialization;

namespace Cemaco.Domain;

// Viaja como texto: un número cambiaría de significado si se reordena la lista.
[JsonConverter(typeof(JsonStringEnumConverter<EstadoDePedido>))]
public enum EstadoDePedido
{
    Recibido,
    Preparando,
    EnCamino,
    ListoParaRecoger,
    Entregado,
    Cancelado,
}

/// <summary>El responsable es un correo del personal. Es nulo en el primero: lo hizo el cliente al pagar.</summary>
public sealed record CambioDeEstado(EstadoDePedido Estado, DateTimeOffset Fecha, string? Responsable);
