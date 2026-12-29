import { getProductsByIds } from '../../data/products';
export function packageSnacks(item) {
  return (item.snacks ?? []).map(({ quantity, productId }) => {
    const [product] = getProductsByIds([productId]);
    return productId === 'algodon-azucar'
      ? `${quantity} algodones de azúcar`
      : `${quantity} unidades de ${product.name}`;
  });
}
export const courtesyNotice =
  'Consulta con PlayPop qué juegos de cortesía puedes elegir según la disponibilidad.';
