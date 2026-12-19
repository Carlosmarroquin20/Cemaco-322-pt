namespace Cemaco.Application;

/// <summary>La petición es válida, pero choca con lo que ya está guardado. La API responde 409.</summary>
public sealed class ConflictoException(string mensaje, Exception? causa = null) : Exception(mensaje, causa)
{
    public static ConflictoException EdicionSimultanea(Exception? causa = null) =>
        new("Otra persona modificó este producto. Vuelve a cargarlo antes de guardar.", causa);
}
