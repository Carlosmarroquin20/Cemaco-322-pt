using Cemaco.Application.Carrito;
using Cemaco.Domain;

namespace Cemaco.Application.Asistente;

/// <param name="Texto"></param>
/// <param name="Propuesta">Los productos que el asistente sugiere, con precio y total de la base.</param>
/// <param name="AbrirProductoId">Producto publicado cuya página pidió abrir el cliente.</param>
/// <param name="Reclamo">Un borrador: el cliente elige el pedido, lo revisa y lo envía.</param>
public sealed record RespuestaDelAsistente(
    string Texto,
    CarritoRevisado? Propuesta,
    Guid? AbrirProductoId = null,
    DatosDeReclamo? Reclamo = null);

public sealed record EstadoDelAsistente(bool Disponible);
