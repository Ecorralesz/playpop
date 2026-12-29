import { businessRules } from '../../../data/businessRules';
import './WhyChoosePlayPop.css';
const { reservation, transportation, installation } = businessRules;
export default function WhyChoosePlayPop() {
  return (
    <section className="scene booking">
      <h2>Antes de reservar</h2>
      <dl>
        <dt>Reserva y pago</dt>
        <dd>
          {reservation.deposit} Puedes pagar por SINPE Móvil. Si alquilas equipo,{' '}
          {reservation.balance.charAt(0).toLowerCase() + reservation.balance.slice(1)}{' '}
          {reservation.notice}
        </dd>
        <dt>Cobertura</dt>
        <dd>{transportation.coverageAreas.join('. ')}.</dd>
        <dt>Transporte e instalación</dt>
        <dd>
          {transportation.notice} {installation}
        </dd>
      </dl>
    </section>
  );
}
