namespace Cemaco.Application.Tarjetas;

/// <summary>Lo que se muestra siempre. Vence va como mes y año: "12/30".</summary>
public sealed record TarjetaDelCliente(string UltimosCuatro, string Vence, decimal Saldo);

/// <summary>Los datos para pagar.</summary>
public sealed record DatosDeTarjeta(string Numero, string Vence, string Cvv);
