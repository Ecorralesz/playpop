import { GENERAL_QUOTATION_URL } from '../../../config/contact';
import './FinalCTA.css';
export default function FinalCTA() {
  return (
    <section className="scene final-cta">
      <h2>¿Cuándo celebramos?</h2>
      <p>Cuéntanos la fecha, el lugar y qué productos te interesan.</p>
      <a className="ticket" href={GENERAL_QUOTATION_URL} target="_blank" rel="noreferrer">
        <i aria-hidden="true" className="bi bi-whatsapp" /> Cotizar por WhatsApp
      </a>
    </section>
  );
}
