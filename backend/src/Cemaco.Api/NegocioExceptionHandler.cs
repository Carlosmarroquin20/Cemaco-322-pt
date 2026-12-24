using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Cemaco.Application.Asistente;
using Cemaco.Domain;
using Microsoft.AspNetCore.Diagnostics;

namespace Cemaco.Api;

/// <summary>Convierte en una respuesta clara los rechazos esperados. Lo demás sigue siendo un error 500.</summary>
internal sealed class NegocioExceptionHandler : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        IResult? respuesta = exception switch
        {
            ConflictoException => TypedResults.Problem(exception.Message, statusCode: StatusCodes.Status409Conflict),
            PagoRechazadoException =>
                TypedResults.Problem(exception.Message, statusCode: StatusCodes.Status402PaymentRequired),
            ValidationException => TypedResults.Problem(exception.Message, statusCode: StatusCodes.Status400BadRequest),
            AsistenteNoDisponibleException or AsistenteOcupadoException =>
                TypedResults.Problem(exception.Message, statusCode: StatusCodes.Status503ServiceUnavailable),
            // El JSON trae un dato de otro tipo, como un precio vacío: la ruta "$.precio" dice cuál es.
            BadHttpRequestException { InnerException: JsonException { Path: ['$', '.', .. var campo] } } =>
                TypedResults.ValidationProblem(new Dictionary<string, string[]> { [campo] = ["El valor no es válido."] }),
            // Por ejemplo, 413 si el archivo pesa demasiado. Su mensaje es interno y está en inglés.
            BadHttpRequestException error => TypedResults.Problem(statusCode: error.StatusCode),
            _ => null,
        };
        if (respuesta is null)
        {
            return false;
        }

        if (exception is AsistenteOcupadoException)
        {
            // Le dice al chat que puede reintentar. Sin esta cabecera, un 503 lo deja como no disponible.
            context.Response.Headers.RetryAfter = "10";
        }

        await respuesta.ExecuteAsync(context);
        return true;
    }
}
