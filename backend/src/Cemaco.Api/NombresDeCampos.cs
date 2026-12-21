using System.Text.Json;

namespace Cemaco.Api;

/// <summary>
/// Los errores de validación nombran cada campo igual que el JSON: "entrega.telefono" y no "Entrega.Telefono". La
/// política de .NET solo cambia la primera letra de toda la ruta.
/// </summary>
internal sealed class NombresDeCampos : JsonNamingPolicy
{
    public override string ConvertName(string name) => string.Join('.', name.Split('.').Select(CamelCase.ConvertName));
}
