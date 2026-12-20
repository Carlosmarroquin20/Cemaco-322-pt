namespace Cemaco.Application.Productos;

/// <summary>Un producto con stock bajo y sin imagen cuenta en los dos, igual que en los filtros.</summary>
public sealed record ResumenDeProductos(int Total, int Publicados, int StockBajo, int SinImagen);
