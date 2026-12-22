using System.ComponentModel.DataAnnotations;

namespace Cemaco.Domain;

/// <summary>Un pedido ya pagado. Guarda una copia de los nombres y precios: el producto puede cambiar después.</summary>
public sealed class Pedido
{
    /// <summary>En quetzales. Recoger en tienda no cuesta.</summary>
    public const decimal CostoADomicilio = 35m;

    private readonly List<LineaDePedido> _lineas = [];
    private readonly List<CambioDeEstado> _cambios = [];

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
        Registrar(EstadoDePedido.Recibido, creadoEn, responsable: null);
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

    public EstadoDePedido Estado { get; private set; }

    /// <summary>Quién hizo cada cambio y cuándo.</summary>
    public IReadOnlyList<CambioDeEstado> Cambios => _cambios;

    /// <summary>Los estados que le faltan, en orden. Vacío si ya se entregó o se canceló.</summary>
    public IEnumerable<EstadoDePedido> Pendientes =>
        new[]
        {
            EstadoDePedido.Recibido,
            EstadoDePedido.Preparando,
            Tienda is null ? EstadoDePedido.EnCamino : EstadoDePedido.ListoParaRecoger,
            EstadoDePedido.Entregado,
        }
        .SkipWhile(estado => estado != Estado)
        .Skip(1);

    /// <summary>Solo mientras los productos sigan en la tienda: así se pueden devolver al inventario.</summary>
    public bool SePuedeCancelar =>
        Estado is EstadoDePedido.Recibido or EstadoDePedido.Preparando or EstadoDePedido.ListoParaRecoger;

    /// <exception cref="ConflictoException">No es el estado que sigue, o alguien ya lo cambió.</exception>
    public void Avanzar(EstadoDePedido nuevo, string responsable, DateTimeOffset fecha)
    {
        if (!Pendientes.Take(1).Contains(nuevo))
        {
            throw new ConflictoException("El pedido ya cambió o no puede pasar a ese estado. Revisa en qué estado está.");
        }

        Registrar(nuevo, fecha, responsable);
    }

    /// <exception cref="ConflictoException">Ya salió de la tienda, se entregó o se canceló.</exception>
    public void Cancelar(string responsable, DateTimeOffset fecha)
    {
        if (!SePuedeCancelar)
        {
            throw new ConflictoException("Este pedido ya no se puede cancelar. Revisa en qué estado está.");
        }

        Registrar(EstadoDePedido.Cancelado, fecha, responsable);
    }

    private void Registrar(EstadoDePedido estado, DateTimeOffset fecha, string? responsable)
    {
        Estado = estado;
        _cambios.Add(new(estado, fecha, responsable));
    }
}

public sealed record LineaDePedido(Guid ProductoId, string Nombre, decimal Precio, int Cantidad)
{
    public decimal Subtotal => Precio * Cantidad;
}
