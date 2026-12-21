using System.Globalization;
using Cemaco.Domain;

namespace Cemaco.Application.Tarjetas;

public sealed class TarjetaService(ITarjetaRepository tarjetas, ICifradoDeTarjetas cifrado, TimeProvider reloj)
{
    public Tarjeta Emitir(Guid clienteId)
    {
        var numero = NumeroDeTarjeta.Generar();
        var hoy = DateOnly.FromDateTime(reloj.GetUtcNow().UtcDateTime);
        return new(clienteId, numero, cifrado.Cifrar(numero, clienteId), Tarjeta.CalcularVencimiento(hoy));
    }

    public async Task<TarjetaDelCliente> VerAsync(Guid clienteId, CancellationToken cancelacion)
    {
        var tarjeta = await tarjetas.BuscarPorClienteAsync(clienteId, cancelacion);
        return new(tarjeta.UltimosCuatro, Escribir(tarjeta.Vence), tarjeta.Saldo);
    }

    /// <summary>Quien llama debe confirmar antes la contraseña del dueño.</summary>
    public async Task<DatosDeTarjeta> RevelarAsync(Guid clienteId, CancellationToken cancelacion)
    {
        var tarjeta = await tarjetas.BuscarPorClienteAsync(clienteId, cancelacion);
        var numero = cifrado.Descifrar(tarjeta.NumeroCifrado, clienteId);
        return new(numero, Escribir(tarjeta.Vence), cifrado.CalcularCvv(numero, tarjeta.Vence));
    }

    private static string Escribir(DateOnly vence) => vence.ToString("MM/yy", CultureInfo.InvariantCulture);
}
