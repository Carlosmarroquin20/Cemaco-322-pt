namespace Cemaco.Domain;

/// <summary>Tarjeta Cemaco Demo: dinero de prueba. Cada cliente tiene una y solo sirve con su cuenta.</summary>
public sealed class Tarjeta
{
    /// <summary>En quetzales.</summary>
    public const decimal SaldoInicial = 10_000m;

    public const int AniosDeVigencia = 4;

    public Tarjeta(Guid clienteId, string numero, byte[] numeroCifrado, DateOnly vence)
    {
        ClienteId = clienteId;
        NumeroCifrado = numeroCifrado;
        UltimosCuatro = numero[^4..];
        Vence = vence;
        Saldo = SaldoInicial;
    }

    // Lo usa EF Core al leer de la base.
    private Tarjeta()
    {
    }

    public Guid ClienteId { get; private init; }

    public byte[] NumeroCifrado { get; private init; } = [];

    /// <summary>Aparte, para mostrarlos sin descifrar el número.</summary>
    public string UltimosCuatro { get; private init; } = "";

    /// <summary>El último día en que sirve.</summary>
    public DateOnly Vence { get; private init; }

    public decimal Saldo { get; private set; }

    /// <exception cref="PagoRechazadoException">El saldo no alcanza.</exception>
    public void Cobrar(decimal total)
    {
        if (total > Saldo)
        {
            throw new PagoRechazadoException("El saldo de tu tarjeta no alcanza para este pedido.");
        }

        Saldo -= total;
    }

    public void Reembolsar(decimal total) => Saldo += total;

    public static DateOnly CalcularVencimiento(DateOnly emision) =>
        new DateOnly(emision.Year + AniosDeVigencia, emision.Month, 1).AddMonths(1).AddDays(-1);
}
