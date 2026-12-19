namespace Cemaco.Application.Productos;

/// <summary>Los dos tamaños que se guardan de cada imagen, en WebP. La miniatura es para las listas.</summary>
public sealed record ImagenConvertida(byte[] Completa, byte[] Miniatura);
