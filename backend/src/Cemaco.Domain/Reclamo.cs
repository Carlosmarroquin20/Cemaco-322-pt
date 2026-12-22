using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Cemaco.Domain;

/// <summary>Un problema que el cliente cuenta sobre uno de sus pedidos. No devuelve dinero ni cambia el pedido.</summary>
public sealed class Reclamo
{
    public Reclamo(Guid pedidoId, DatosDeReclamo datos, DateTimeOffset creadoEn)
    {
        Validator.ValidateObject(datos, new ValidationContext(datos), validateAllProperties: true);
        PedidoId = pedidoId;
        Motivo = datos.Motivo;
        Descripcion = datos.Descripcion.Trim();
        CreadoEn = creadoEn;
    }

    // Lo usa EF Core al leer de la base.
    private Reclamo()
    {
    }

    public Guid Id { get; private init; } = Guid.CreateVersion7();

    /// <summary>Lo asigna la base. Es corto, para que el cliente y la tienda lo puedan mencionar.</summary>
    public long Numero { get; private init; }

    /// <summary>Su dueño es el del pedido: guardarlo también aquí permitiría que no coincidan.</summary>
    public Guid PedidoId { get; private init; }

    public MotivoDeReclamo Motivo { get; private init; }

    public string Descripcion { get; private init; } = "";

    public DateTimeOffset CreadoEn { get; private init; }

    public EstadoDeReclamo Estado { get; private set; } = EstadoDeReclamo.Abierto;

    /// <summary>Nula hasta que se cierra.</summary>
    public string? Respuesta { get; private set; }

    /// <summary>El correo de la última persona que lo atendió. Nulo mientras siga abierto.</summary>
    public string? Responsable { get; private set; }

    /// <summary>Cuándo lo atendió el responsable.</summary>
    public DateTimeOffset? AtendidoEn { get; private set; }

    /// <exception cref="ConflictoException">Alguien ya lo está revisando o ya lo cerró.</exception>
    public void Revisar(string responsable, DateTimeOffset fecha)
    {
        if (Estado != EstadoDeReclamo.Abierto)
        {
            throw new ConflictoException("Otra persona ya atendió este reclamo. Revisa en qué estado está.");
        }

        Atender(EstadoDeReclamo.EnRevision, responsable, fecha);
    }

    /// <summary>No se puede cerrar sin explicarle al cliente qué se decidió.</summary>
    /// <exception cref="ConflictoException">Ya está cerrado.</exception>
    public void Cerrar(RespuestaDeReclamo respuesta, string responsable, DateTimeOffset fecha)
    {
        Validator.ValidateObject(respuesta, new ValidationContext(respuesta), validateAllProperties: true);
        if (Estado == EstadoDeReclamo.Cerrado)
        {
            throw new ConflictoException("Este reclamo ya está cerrado. Tu respuesta no se guardó.");
        }

        Respuesta = respuesta.Respuesta.Trim();
        Atender(EstadoDeReclamo.Cerrado, responsable, fecha);
    }

    private void Atender(EstadoDeReclamo estado, string responsable, DateTimeOffset fecha)
    {
        Estado = estado;
        Responsable = responsable;
        AtendidoEn = fecha;
    }
}

/// <summary>Lo que escribe el cliente, o lo que el asistente le deja preparado.</summary>
public sealed record DatosDeReclamo
{
    public const int DescripcionMaxima = 1000;

    // Sin esto se aceptaría un número que no es ningún motivo.
    [EnumDataType(typeof(MotivoDeReclamo), ErrorMessage = "Elige un motivo de la lista.")]
    public required MotivoDeReclamo Motivo { get; init; }

    [Required(ErrorMessage = "Cuéntanos qué pasó.")]
    [MaxLength(DescripcionMaxima, ErrorMessage = "Puedes escribir hasta {1} caracteres.")]
    [RegularExpression(@"[\P{Cc}\r\n\t]+", ErrorMessage = "El texto tiene caracteres no válidos.")]
    public required string Descripcion { get; init; }
}

public sealed record RespuestaDeReclamo
{
    public const int Maximo = 1000;

    [Required(ErrorMessage = "Escribe la respuesta para el cliente.")]
    [MaxLength(Maximo, ErrorMessage = "La respuesta acepta hasta {1} caracteres.")]
    [RegularExpression(@"[\P{Cc}\r\n\t]+", ErrorMessage = "La respuesta tiene caracteres no válidos.")]
    public required string Respuesta { get; init; }
}

[JsonConverter(typeof(JsonStringEnumConverter<MotivoDeReclamo>))]
public enum MotivoDeReclamo
{
    Garantia,
    Devolucion,
    Entrega,
    Otro,
}

[JsonConverter(typeof(JsonStringEnumConverter<EstadoDeReclamo>))]
public enum EstadoDeReclamo
{
    Abierto,
    EnRevision,
    Cerrado,
}
