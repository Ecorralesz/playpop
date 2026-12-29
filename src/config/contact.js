import { formatColones, pricing } from '../data/pricing.js';
import { businessRules } from '../data/businessRules.js';

export const WHATSAPP_URL = 'https://wa.me/50663892727';
export const CONTACT_EMAIL = 'playpop.cr@gmail.com';
export const EMAIL_URL = `mailto:${CONTACT_EMAIL}`;

export function snackSubtotal(quantity) {
  const { unitPrice, minimumQuantity } = pricing.snacks;
  if (!['string', 'number'].includes(typeof quantity) || !/^\d+$/.test(String(quantity)))
    return null;
  const count = Number(quantity);
  return count >= minimumQuantity && count <= Math.floor(Number.MAX_SAFE_INTEGER / unitPrice)
    ? count * unitPrice
    : null;
}

// Callers supply the selected reference price; price tables stay in pricing.js.
export const getQuotationUrl = ({
  name,
  hours,
  price,
  isPackage = false,
  quantity,
  includedSnacks = [],
} = {}) => {
  const snack = quantity !== undefined;
  const subtotal = snack ? snackSubtotal(quantity) : null;
  if (snack && subtotal === null) return null;
  const amount = snack
    ? formatColones(pricing.snacks.unitPrice)
    : price == null
      ? null
      : formatColones(price);
  const message = [
    name
      ? `Hola, me gustaría cotizar ${isPackage ? 'el paquete ' : ''}${name} de PlayPop.`
      : 'Hola, me gustaría cotizar un evento con PlayPop.',
    '',
    name ? `${isPackage ? 'Paquete' : 'Producto'}: ${name}` : null,
    hours ? `Duración seleccionada: ${hours} horas` : null,
    snack
      ? `Precio por unidad: ${amount}`
      : amount
        ? `Precio de referencia: ${amount}`
        : isPackage
          ? 'Precio de referencia: Consultar'
          : null,
    ...includedSnacks.map((label) => `Incluye: ${label}`),
    snack ? `Cantidad: ${Number(quantity)} unidades` : null,
    snack ? `Subtotal: ${formatColones(subtotal)}` : null,
    '',
    'Fecha del evento: ____.',
    'Hora aproximada de inicio: ____.',
    snack ? null : 'Edades de los participantes: ____.',
    'Ubicación del evento: ____.',
    'Me gustaría consultar disponibilidad y transporte para mi evento.',
    'El transporte se cotiza por separado según la ubicación.',
    businessRules.reservation.deposit,
    snack
      ? null
      : name
        ? businessRules.reservation.balance
        : 'Para alquileres de equipo: ' + businessRules.reservation.balance,
    'Este mensaje no confirma disponibilidad ni reservación.',
  ]
    .filter((line) => line !== null)
    .join('\n');
  return `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`;
};

export const GENERAL_QUOTATION_URL = getQuotationUrl();
