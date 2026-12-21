namespace Cemaco.Application.Asistente;

/// <summary>Falta la llave, se llegó al tope del día o el proveedor falló. La tienda sigue funcionando.</summary>
public sealed class AsistenteNoDisponibleException(Exception? causa = null)
    : Exception("El asistente no está disponible por ahora.", causa);
