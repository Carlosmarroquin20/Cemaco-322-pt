using System.ComponentModel.DataAnnotations;

namespace Cemaco.Domain;

/// <summary>Un pedido ya pagado. Guarda una copia de los nombres y precios: el producto puede cambiar después.</summary>
public sealed class Pedido
{
    /// <summary>En quetzales. Recoger en tienda no cuesta.</summary>
    public const decimal CostoADomicilio = 35m;

    private readonly List<LineaDePedido> _lineas = [];

    public Pedido(
        Guid clienteId,
        Guid intento,
        DatosDeEntrega entrega,
        IEnumerable<LineaDePedido> lineas,
        string ultimosCuatro,
        DateTimeOffset creadoEn)
    {
        Validator.ValidateObject(entrega, new ValidationContext(entrega), validateAllProperties: true);
        var lista = lineas.ToList();
        if (lista.Count == 0)
        {
            throw new ValidationException("El pedido debe tener al menos un producto.");
        }

        ClienteId = clienteId;
        Intento = intento;
        Recibe = entrega.Recibe.Trim();
        Telefono = entrega.Telefono;
        Tienda = string.IsNullOrEmpty(entrega.Tienda) ? null : entrega.Tienda;
        Direccion = Tienda is null ? entrega.Direccion!.Trim() : null;
        _lineas.AddRange(lista);
        CostoDeEnvio = Tienda is null ? CostoADomicilio : 0;
        Total = _lineas.Sum(linea => linea.Subtotal) + CostoDeEnvio;
        UltimosCuatro = ultimosCuatro;
        CreadoEn = creadoEn;
    }

    // Lo usa EF Core al leer de la base.
    private Pedido()
    {
    }

    public Guid Id { get; private init; } = Guid.CreateVersion7();

    /// <summary>Lo asigna la base. Es corto, para que el cliente y la tienda lo puedan mencionar.</summary>
    public long Numero { get; private init; }

    public Guid ClienteId { get; private init; }

    /// <summary>Lo crea el navegador, uno por compra. Si la petición se repite, evita cobrarla dos veces.</summary>
    public Guid Intento { get; private init; }

    public DateTimeOffset CreadoEn { get; private init; }

    public string Recibe { get; private init; } = "";

    public string Telefono { get; private init; } = "";

    /// <summary>Nula si se recoge en una tienda.</summary>
    public string? Direccion { get; private init; }

    /// <summary>Nula si es a domicilio.</summary>
    public string? Tienda { get; private init; }

    public IReadOnlyList<LineaDePedido> Lineas => _lineas;

    public decimal CostoDeEnvio { get; private init; }

    public decimal Total { get; private init; }

    /// <summary>De la tarjeta con la que se pagó.</summary>
    public string UltimosCuatro { get; private init; } = "";
}

public sealed record LineaDePedido(Guid ProductoId, string Nombre, decimal Precio, int Cantidad)
{
    public decimal Subtotal => Precio * Cantidad;
}
