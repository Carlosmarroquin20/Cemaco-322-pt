namespace Cemaco.Application.Tarjetas;

public interface ICifradoDeTarjetas
{
    /// <summary>El resultado queda atado al cliente: copiado a la tarjeta de otro, no se puede descifrar.</summary>
    byte[] Cifrar(string numero, Guid clienteId);

    string Descifrar(byte[] numeroCifrado, Guid clienteId);

    /// <summary>El CVV no se guarda: siempre sale igual para el mismo número y vencimiento.</summary>
    string CalcularCvv(string numero, DateOnly vence);
}
