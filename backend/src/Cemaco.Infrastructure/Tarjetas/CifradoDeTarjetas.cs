using System.Buffers.Binary;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using Cemaco.Application.Tarjetas;
using Microsoft.Extensions.Options;

namespace Cemaco.Infrastructure.Tarjetas;

/// <summary>AES-256-GCM: además de ocultar el número, detecta si alguien lo cambió en la base.</summary>
internal sealed class CifradoDeTarjetas : ICifradoDeTarjetas
{
    private static readonly int _bytesDelNonce = AesGcm.NonceByteSizes.MaxSize;
    private static readonly int _bytesDeLaMarca = AesGcm.TagByteSizes.MaxSize;

    // Dos llaves derivadas de una: usar la misma para dos fines distintos debilita ambos.
    private readonly byte[] _llaveDelNumero;
    private readonly byte[] _llaveDelCvv;

    public CifradoDeTarjetas(IOptions<TarjetasOptions> opciones)
    {
        var llave = Convert.FromBase64String(opciones.Value.Llave);
        _llaveDelNumero = Derivar(llave, "numero");
        _llaveDelCvv = Derivar(llave, "cvv");
    }

    // Se guarda junto: nonce, marca y número cifrado.
    public byte[] Cifrar(string numero, Guid clienteId)
    {
        var claro = Encoding.ASCII.GetBytes(numero);
        var guardado = new byte[_bytesDelNonce + _bytesDeLaMarca + claro.Length];
        var nonce = guardado.AsSpan(0, _bytesDelNonce);
        RandomNumberGenerator.Fill(nonce);

        using var aes = new AesGcm(_llaveDelNumero, _bytesDeLaMarca);
        aes.Encrypt(
            nonce,
            claro,
            guardado.AsSpan(_bytesDelNonce + _bytesDeLaMarca),
            guardado.AsSpan(_bytesDelNonce, _bytesDeLaMarca),
            clienteId.ToByteArray());
        return guardado;
    }

    public string Descifrar(byte[] numeroCifrado, Guid clienteId)
    {
        var claro = new byte[numeroCifrado.Length - _bytesDelNonce - _bytesDeLaMarca];

        using var aes = new AesGcm(_llaveDelNumero, _bytesDeLaMarca);
        aes.Decrypt(
            numeroCifrado.AsSpan(0, _bytesDelNonce),
            numeroCifrado.AsSpan(_bytesDelNonce + _bytesDeLaMarca),
            numeroCifrado.AsSpan(_bytesDelNonce, _bytesDeLaMarca),
            claro,
            clienteId.ToByteArray());
        return Encoding.ASCII.GetString(claro);
    }

    public string CalcularCvv(string numero, DateOnly vence)
    {
        var datos = string.Create(CultureInfo.InvariantCulture, $"{numero}|{vence:yyyy-MM-dd}");
        var hash = HMACSHA256.HashData(_llaveDelCvv, Encoding.ASCII.GetBytes(datos));
        return (BinaryPrimitives.ReadUInt32BigEndian(hash) % 1000).ToString("D3", CultureInfo.InvariantCulture);
    }

    private static byte[] Derivar(byte[] llave, string uso) =>
        HKDF.DeriveKey(HashAlgorithmName.SHA256, llave, TarjetasOptions.BytesDeLaLlave, info: Encoding.ASCII.GetBytes(uso));
}
