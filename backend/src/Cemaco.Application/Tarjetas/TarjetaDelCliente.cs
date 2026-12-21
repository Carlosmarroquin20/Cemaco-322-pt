using System.ComponentModel.DataAnnotations;

namespace Cemaco.Application.Tarjetas;

/// <summary>Lo que se muestra siempre. Vence va como mes y año: "12/30".</summary>
public sealed record TarjetaDelCliente(string UltimosCuatro, string Vence, decimal Saldo);

/// <summary>Los datos para pagar.</summary>
public sealed record DatosDeTarjeta(
    [Required(ErrorMessage = "Escribe el número de la tarjeta.")]
    [RegularExpression("[0-9]{16}", ErrorMessage = "El número debe tener 16 dígitos.")]
    string Numero,
    [Required(ErrorMessage = "Escribe el vencimiento.")]
    [RegularExpression("(0[1-9]|1[0-2])/[0-9]{2}", ErrorMessage = "Escribe el vencimiento como 12/30.")]
    string Vence,
    [Required(ErrorMessage = "Escribe el CVV.")]
    [RegularExpression("[0-9]{3}", ErrorMessage = "El CVV debe tener 3 dígitos.")]
    string Cvv);
