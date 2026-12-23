using System.Text.Json.Serialization;

namespace Cemaco.Domain;

[JsonConverter(typeof(JsonStringEnumConverter<Rol>))]
public enum Rol
{
    Colaborador,
    Administrador,
}
