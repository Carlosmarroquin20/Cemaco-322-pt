using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using System.Text.Json.Serialization;
using Cemaco.Application.Busqueda;
using Cemaco.Application.Carrito;
using Cemaco.Application.Productos;
using Cemaco.Domain;

namespace Cemaco.Application.Asistente;

/// <summary>
/// Lo único que el modelo puede hacer, y todo es de lectura: aunque alguien lo convenza de otra cosa, no tiene cómo
/// cambiar un precio, el inventario ni un pedido, ni enviar un reclamo. Sus argumentos se revisan como cualquier entrada de afuera.
/// </summary>
internal sealed class HerramientasDelAsistente(ProductoService productos, CarritoService carrito)
{
    public const int LlamadasPorTurno = 5;
    public const int ProductosPorPropuesta = 6;
    public const int DescripcionMaxima = 1500;
    private const int ResultadosDeBusqueda = 8;

    private const string BuscarProductos = "buscar_productos";
    private const string VerProducto = "ver_producto";
    private const string MostrarProductos = "mostrar_productos";
    private const string AbrirProducto = "abrir_producto";
    private const string PrepararReclamo = "preparar_reclamo";

    private static readonly JsonSerializerOptions Lectura = new(JsonSerializerOptions.Web)
    {
        RespectNullableAnnotations = true,
        RespectRequiredConstructorParameters = true,
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
    };

    public static IReadOnlyList<Herramienta> Lista { get; } =
    [
        new(BuscarProductos, "Busca productos a la venta en todo el catálogo publicado. Devuelve hasta 8, con su id, nombre y precio en quetzales. Es solo una consulta interna: el cliente NO ve estos resultados hasta que llames a mostrar_productos.", Esquema("""
            {
              "type": "object",
              "properties": {
                "texto": { "type": "string", "description": "Qué busca el cliente, en pocas palabras. Puede ser vacío para listar el catálogo o buscar por precio." },
                "precioMinimo": { "type": "number", "description": "Precio mínimo en quetzales, opcional." },
                "precioMaximo": { "type": "number", "description": "Precio máximo en quetzales, si dio un presupuesto." },
                "ordenarPor": { "type": "string", "enum": ["relevancia", "precio_asc", "precio_desc"], "description": "Orden opcional: precio_asc para los más baratos, precio_desc para los más caros." }
              },
              "required": ["texto"]
            }
            """)),
        new(VerProducto, "Devuelve la descripción, la categoría y productos similares de un producto. Es solo una consulta interna: el cliente NO ve este resultado.", Esquema("""
            {
              "type": "object",
              "properties": { "id": { "type": "string", "description": "El id del producto." } },
              "required": ["id"]
            }
            """)),
        new(MostrarProductos, $"Muestra al cliente tarjetas visuales con hasta {ProductosPorPropuesta} productos, su precio, total y botón para agregarlos al carrito. Llámala antes de redactar tu respuesta cuando recomiendes productos, cotices o respondas cuánto cuesta algo. Reemplaza lo que mostraste antes.", Esquema($$"""
            {
              "type": "object",
              "properties": {
                "productos": {
                  "type": "array",
                  "maxItems": {{ProductosPorPropuesta}},
                  "items": {
                    "type": "object",
                    "properties": {
                      "productoId": { "type": "string", "description": "El valor del campo id devuelto por buscar_productos o ver_producto." },
                      "cantidad": { "type": "integer", "minimum": 1, "maximum": {{CarritoService.CantidadMaxima}}, "description": "Cantidad de unidades; usa 1 si el cliente no indicó otra." }
                    },
                    "required": ["productoId", "cantidad"]
                  }
                }
              },
              "required": ["productos"]
            }
            """)),
        new(AbrirProducto, "Abre la página de un producto publicado cuando el cliente pide ir a ella o confirma que quiere verla.", Esquema("""
            {
              "type": "object",
              "properties": { "id": { "type": "string", "description": "El id del producto." } },
              "required": ["id"]
            }
            """)),
        new(PrepararReclamo, "Deja listo el texto de un reclamo para que el cliente elija su pedido, lo revise y lo envíe. No lo envía.", Esquema($$"""
            {
              "type": "object",
              "properties": {
                "motivo": { "type": "string", "enum": ["{{string.Join("\", \"", Enum.GetNames<MotivoDeReclamo>())}}"] },
                "descripcion": { "type": "string", "maxLength": {{DatosDeReclamo.DescripcionMaxima}}, "description": "Qué pasó, en primera persona y solo con lo que el cliente contó." }
              },
              "required": ["motivo", "descripcion"]
            }
            """)),
    ];

    /// <summary>Lo último que el modelo pidió mostrar.</summary>
    public CarritoRevisado? Propuesta { get; private set; }

    /// <summary>El último producto publicado que el cliente pidió abrir.</summary>
    public Guid? AbrirProductoId { get; private set; }

    /// <summary>El último reclamo que dejó preparado. Todavía no existe: solo el cliente lo puede enviar.</summary>
    public DatosDeReclamo? Reclamo { get; private set; }

    public async Task<IReadOnlyList<ResultadoDeHerramienta>> EjecutarAsync(
        IReadOnlyList<LlamadaAHerramienta> llamadas, CancellationToken cancelacion)
    {
        var resultados = new List<ResultadoDeHerramienta>();
        foreach (var llamada in llamadas)
        {
            var resultado = resultados.Count < LlamadasPorTurno
                ? await EjecutarAsync(llamada, cancelacion)
                : Error($"Usa como máximo {LlamadasPorTurno} herramientas a la vez.");
            resultados.Add(new(llamada, JsonSerializer.SerializeToElement(resultado, JsonSerializerOptions.Web)));
        }

        return resultados;
    }

    private async Task<object> EjecutarAsync(LlamadaAHerramienta llamada, CancellationToken cancelacion)
    {
        try
        {
            return llamada.Nombre switch
            {
                BuscarProductos => await BuscarAsync(Leer<Busqueda>(llamada), cancelacion),
                VerProducto => await VerAsync(Leer<Consulta>(llamada), cancelacion),
                MostrarProductos => await MostrarAsync(Leer<Seleccion>(llamada), cancelacion),
                AbrirProducto => await AbrirAsync(Leer<Consulta>(llamada), cancelacion),
                PrepararReclamo => Preparar(Leer<DatosDeReclamo>(llamada)),
                _ => Error("No existe esa herramienta."),
            };
        }
        catch (JsonException)
        {
            return llamada.Nombre == MostrarProductos
                ? Error($"Los argumentos no tienen el formato pedido. Usa productos con productoId (UUID del campo id) y cantidad (entero de 1 a {CarritoService.CantidadMaxima}).")
                : Error("Los argumentos no tienen el formato pedido.");
        }
    }

    private async Task<object> BuscarAsync(Busqueda busqueda, CancellationToken cancelacion)
    {
        if (busqueda.Texto.Length > Buscador.TextoMaximo)
        {
            return Error($"La búsqueda acepta hasta {Buscador.TextoMaximo} caracteres.");
        }

        if (busqueda.PrecioMinimo is < 0 || busqueda.PrecioMaximo is < 0)
        {
            return Error("El precio no puede ser negativo.");
        }

        if (busqueda.PrecioMinimo is { } min && busqueda.PrecioMaximo is { } max && min > max)
        {
            return Error("El precio mínimo no puede ser mayor que el máximo.");
        }

        if (busqueda.OrdenarPor is not (null or "relevancia" or "precio_asc" or "precio_desc"))
        {
            return Error("El orden solo puede ser relevancia, precio_asc o precio_desc.");
        }

        var encontrados = await productos.BuscarParaAsistenteAsync(
            busqueda.Texto,
            busqueda.PrecioMinimo,
            busqueda.PrecioMaximo,
            busqueda.OrdenarPor,
            ResultadosDeBusqueda,
            cancelacion);
        return encontrados
            .Select(producto => new { producto.Id, producto.Nombre, producto.Precio })
            .ToList();
    }

    private async Task<object> VerAsync(Consulta consulta, CancellationToken cancelacion)
    {
        var detalle = await productos.BuscarProductoDeTiendaAsync(consulta.Id, cancelacion);
        if (detalle is null)
        {
            return Error("Ese producto no está a la venta.");
        }

        return new
        {
            detalle.Id,
            detalle.Nombre,
            detalle.Precio,
            Categoria = detalle.Categoria.Nombre,
            Descripcion = detalle.Descripcion.Length > DescripcionMaxima
                ? detalle.Descripcion[..DescripcionMaxima]
                : detalle.Descripcion,
            Similares = detalle.Similares.Select(similar => new { similar.Id, similar.Nombre, similar.Precio }),
        };
    }

    private async Task<object> MostrarAsync(Seleccion seleccion, CancellationToken cancelacion)
    {
        // La lectura estricta no revisa que un elemento de la lista sea null.
        if (seleccion.Productos.Any(linea => linea is null))
        {
            return Error("Falta un producto.");
        }

        if (seleccion.Productos.Count is 0 or > ProductosPorPropuesta)
        {
            return Error($"Muestra entre 1 y {ProductosPorPropuesta} productos.");
        }

        if (seleccion.Productos.Any(linea => linea.Cantidad is < 1 or > CarritoService.CantidadMaxima))
        {
            return Error($"La cantidad va de 1 a {CarritoService.CantidadMaxima}.");
        }

        var lineas = seleccion.Productos
            .Select(linea => new LineaDeCarrito(linea.ProductoId, linea.Cantidad))
            .ToList();
        var revisado = await carrito.RevisarAsync(new(lineas), cancelacion);
        if (revisado.Lineas.Count > 0)
        {
            // Lo que no se vende no se muestra, ni siquiera su id.
            Propuesta = revisado with { NoDisponibles = [] };
        }

        return new
        {
            Mostrados = revisado.Lineas.Select(linea => new { linea.ProductoId, linea.Nombre, linea.Cantidad }),
            revisado.Total,
            NoEstanALaVenta = revisado.NoDisponibles.Count,
        };
    }

    private async Task<object> AbrirAsync(Consulta consulta, CancellationToken cancelacion)
    {
        var detalle = await productos.BuscarProductoDeTiendaAsync(consulta.Id, cancelacion);
        if (detalle is null)
        {
            return Error("Ese producto no está a la venta.");
        }

        AbrirProductoId = detalle.Id;
        return new { Abierto = true, detalle.Id, detalle.Nombre };
    }

    private object Preparar(DatosDeReclamo datos)
    {
        var errores = new List<ValidationResult>();
        if (!Validator.TryValidateObject(datos, new ValidationContext(datos), errores, validateAllProperties: true))
        {
            return Error(string.Join(' ', errores.Select(error => error.ErrorMessage)));
        }

        Reclamo = datos;
        return new { Preparado = true, Enviado = false };
    }

    private static T Leer<T>(LlamadaAHerramienta llamada) =>
        llamada.Argumentos.Deserialize<T>(Lectura) ?? throw new JsonException();

    private static object Error(string mensaje) => new { Error = mensaje };

    private static JsonElement Esquema(string json) => JsonDocument.Parse(json).RootElement.Clone();

    private sealed record Busqueda(
        string Texto,
        decimal? PrecioMinimo = null,
        decimal? PrecioMaximo = null,
        string? OrdenarPor = null);

    private sealed record Consulta(Guid Id);

    private sealed record ProductoMostrado(Guid ProductoId, int Cantidad = 1);

    private sealed record Seleccion(IReadOnlyList<ProductoMostrado> Productos);
}
