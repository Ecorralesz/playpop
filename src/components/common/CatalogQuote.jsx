import { getQuotationUrl } from '../../config/contact';
export default function CatalogQuote({ item, isPackage = false, includedSnacks }) {
  return (
    <a
      className="catalog-quote"
      href={getQuotationUrl({
        name: item.name,
        hours: item.rentalHours,
        price: item.price,
        isPackage,
        includedSnacks,
      })}
      target="_blank"
      rel="noreferrer"
      aria-label={`Cotizar ${item.name} por WhatsApp`}
    >
      <i className="bi bi-whatsapp" aria-hidden="true" /> Cotizar
    </a>
  );
}
