using System.Globalization;
using System.Security.Cryptography;
using System.Text;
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
    public async Task<DatosDeTarjeta> RevelarAsync(Guid clienteId, CancellationToken cancelacion) =>
        Descifrar(await tarjetas.BuscarPorClienteAsync(clienteId, cancelacion));

    /// <summary>Lo escrito se compara con la tarjeta del cliente: ninguna otra sirve, tampoco la de otro cliente.</summary>
    /// <exception cref="PagoRechazadoException">No coincide o ya venció.</exception>
    public void ExigirDatosCorrectos(Tarjeta tarjeta, DatosDeTarjeta escritos)
    {
        // Tarda lo mismo aunque solo falle un dígito: el tiempo no ayuda a adivinar.
        var coinciden = CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(escritos.ToString()), Encoding.UTF8.GetBytes(Descifrar(tarjeta).ToString()));
        if (!coinciden || tarjeta.Vence < DateOnly.FromDateTime(reloj.GetUtcNow().UtcDateTime))
        {
            throw new PagoRechazadoException(
                "No se pudo cobrar. Revisa los datos: solo se acepta la Tarjeta Cemaco Demo de tu cuenta.");
        }
    }

    private DatosDeTarjeta Descifrar(Tarjeta tarjeta)
    {
        var numero = cifrado.Descifrar(tarjeta.NumeroCifrado, tarjeta.ClienteId);
        return new(numero, Escribir(tarjeta.Vence), cifrado.CalcularCvv(numero, tarjeta.Vence));
    }

    private static string Escribir(DateOnly vence) => vence.ToString("MM/yy", CultureInfo.InvariantCulture);
}
