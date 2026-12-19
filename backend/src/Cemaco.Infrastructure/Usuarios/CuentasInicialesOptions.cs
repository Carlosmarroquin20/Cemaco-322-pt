namespace Cemaco.Infrastructure.Usuarios;

internal sealed class CuentasInicialesOptions
{
    public CuentaInicial Administrador { get; init; } = new();

    public CuentaInicial Colaborador { get; init; } = new();
}

internal sealed class CuentaInicial
{
    public string Correo { get; init; } = "";

    public string Contrasena { get; init; } = "";
}
