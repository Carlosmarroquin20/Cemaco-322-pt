using Cemaco.Application;
using Microsoft.AspNetCore.Diagnostics;

namespace Cemaco.Api;

internal sealed class ConflictoExceptionHandler : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not ConflictoException)
        {
            return false;
        }

        await TypedResults.Problem(exception.Message, statusCode: StatusCodes.Status409Conflict).ExecuteAsync(context);
        return true;
    }
}
