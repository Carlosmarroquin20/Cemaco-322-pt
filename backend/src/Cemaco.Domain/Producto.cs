using System.ComponentModel.DataAnnotations;
using System.Linq.Expressions;

namespace Cemaco.Domain;

public sealed class Producto
{
    /// <summary>Con esta cantidad o menos, el producto no se muestra en la tienda y el panel lo avisa.</summary>
    public const int InventarioOculto = 5;

    public const int ImagenesMaximas = 6;

    private readonly List<Guid> _imagenes = [];

    public Producto(DatosDeProducto datos) => Actualizar(datos);

    // Lo usa EF Core al leer de la base.
    private Producto()
    {
    }

    /// <summary>Es una expresión para que EF Core aplique la misma regla dentro de la consulta.</summary>
    public static Expression<Func<Producto, bool>> VisibleEnTienda { get; } =
        producto => producto.Inventario > InventarioOculto && producto.Imagenes.Any();

    public static Expression<Func<Producto, bool>> InventarioBajo { get; } =
        producto => producto.Inventario <= InventarioOculto;

    public static Expression<Func<Producto, bool>> SinImagen { get; } = producto => !producto.Imagenes.Any();

    // Las mismas reglas para un producto ya leído. Se compilan una sola vez porque es lento.
    private static readonly Func<Producto, bool> _visibleEnTienda = VisibleEnTienda.Compile();
    private static readonly Func<Producto, bool> _inventarioBajo = InventarioBajo.Compile();

    public Guid Id { get; private init; } = Guid.CreateVersion7();

    public string Nombre { get; private set; } = "";

    public string Descripcion { get; private set; } = "";

    public decimal Precio { get; private set; }

    public string Sku { get; private set; } = "";

    public int Inventario { get; private set; }

    public Guid CategoriaId { get; private set; }

    /// <summary>En el orden en que se muestran. La primera es la principal.</summary>
    public IReadOnlyList<Guid> Imagenes => _imagenes;

    public bool Eliminado { get; private set; }

    /// <summary>Cambia cada vez que se guarda. Sirve para detectar que otra persona lo editó.</summary>
    public uint Version { get; private set; }

    public bool EsVisibleEnTienda() => _visibleEnTienda(this);

    public bool TieneInventarioBajo() => _inventarioBajo(this);

    public void Actualizar(DatosDeProducto datos)
    {
        Validator.ValidateObject(datos, new ValidationContext(datos), validateAllProperties: true);
        var sku = datos.Sku ?? throw new ValidationException("Escribe el SKU.");

        Nombre = datos.Nombre.Trim();
        Descripcion = datos.Descripcion.Trim();
        Precio = datos.Precio;
        // En mayúsculas, para que "abc-1" y "ABC-1" no sean dos productos distintos.
        Sku = sku.ToUpperInvariant();
        Inventario = datos.Inventario;
        CategoriaId = datos.CategoriaId;
    }

    /// <param name="version">La que la persona tenía en pantalla al empezar a editar.</param>
    /// <exception cref="ConflictoException">Alguien guardó el producto después.</exception>
    public void ExigirVersion(uint version)
    {
        if (Version != version)
        {
            throw ConflictoException.EdicionSimultanea();
        }
    }

    public void AgregarImagen(Guid imagen)
    {
        if (_imagenes.Count >= ImagenesMaximas)
        {
            throw new ConflictoException($"Un producto acepta hasta {ImagenesMaximas} imágenes.");
        }

        _imagenes.Add(imagen);
    }

    public void OrdenarImagenes(IReadOnlyCollection<Guid> orden)
    {
        if (orden.Count != _imagenes.Count || !_imagenes.ToHashSet().SetEquals(orden))
        {
            throw new ValidationException("El orden debe incluir cada imagen del producto una sola vez.");
        }

        _imagenes.Clear();
        _imagenes.AddRange(orden);
    }

    public bool QuitarImagen(Guid imagen) => _imagenes.Remove(imagen);

    /// <summary>Descuenta del inventario lo que se vende.</summary>
    /// <exception cref="ConflictoException">No hay tantas unidades.</exception>
    public void Vender(int cantidad)
    {
        if (cantidad > Inventario)
        {
            throw new ConflictoException($"No hay suficientes unidades de {Nombre}. Elige una cantidad menor.");
        }

        Inventario -= cantidad;
    }

    /// <summary>Regresa al inventario lo de un pedido cancelado.</summary>
    public void Devolver(int cantidad) => Inventario += cantidad;

    /// <summary>El registro se conserva para no dañar los pedidos anteriores.</summary>
    public void Eliminar() => Eliminado = true;
}
