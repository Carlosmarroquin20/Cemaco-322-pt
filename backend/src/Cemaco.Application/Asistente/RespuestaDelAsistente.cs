using Cemaco.Application.Carrito;

namespace Cemaco.Application.Asistente;

/// <param name="Texto"></param>
/// <param name="Propuesta">Los productos que el asistente sugiere, con precio y total de la base.</param>
/// <param name="AbrirProductoId">Producto publicado cuya página pidió abrir el cliente.</param>
public sealed record RespuestaDelAsistente(
    string Texto,
    CarritoRevisado? Propuesta,
    Guid? AbrirProductoId = null);

public sealed record EstadoDelAsistente(bool Disponible);
