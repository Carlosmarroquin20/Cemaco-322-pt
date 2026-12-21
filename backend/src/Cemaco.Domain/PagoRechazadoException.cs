namespace Cemaco.Domain;

/// <summary>No se cobró nada. La API responde 402.</summary>
public sealed class PagoRechazadoException(string mensaje) : Exception(mensaje);
