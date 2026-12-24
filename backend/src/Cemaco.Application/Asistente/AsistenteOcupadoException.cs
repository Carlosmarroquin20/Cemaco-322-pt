namespace Cemaco.Application.Asistente;

/// <summary>Hay demasiadas consultas a la vez. A diferencia de "no disponible", se resuelve en segundos.</summary>
public sealed class AsistenteOcupadoException()
    : Exception("El asistente está atendiendo muchas consultas. Espera un momento y vuelve a intentarlo.");
