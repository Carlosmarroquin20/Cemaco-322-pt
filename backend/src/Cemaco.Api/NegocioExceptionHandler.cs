using System.ComponentModel.DataAnnotations;
using Cemaco.Domain;
using Microsoft.AspNetCore.Diagnostics;

namespace Cemaco.Api;

/// <summary>Convierte en una respuesta clara los rechazos esperados. Lo demás sigue siendo un error 500.</summary>
internal sealed class NegocioExceptionHandler : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        var respuesta = exception switch
        {
            ConflictoException => TypedResults.Problem(exception.Message, statusCode: StatusCodes.Status409Conflict),
            ValidationException => TypedResults.Problem(exception.Message, statusCode: StatusCodes.Status400BadRequest),
            // Por ejemplo, 413 si el archivo pesa demasiado. Su mensaje es interno y está en inglés.
            BadHttpRequestException error => TypedResults.Problem(statusCode: error.StatusCode),
            _ => null,
        };
        if (respuesta is null)
        {
            return false;
        }

        await respuesta.ExecuteAsync(context);
        return true;
    }
}
