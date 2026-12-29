import Depth from './Depth';
import { Link } from 'react-router-dom';
import { getProductsByCategory, getProductRoute } from '../../data/products';
import { formatColones } from '../../data/pricing';
const games = getProductsByCategory('game').slice(0, 3);
const snacks = getProductsByCategory('snack');
export function Games() {
  return (
    <section className="scene games">
      <h2>El reto está servido.</h2>
      <div className="lineup">
        {games.map((item, i) => (
          <Depth distance={i === 1 ? -15 : 20} key={item.id}>
            <Link to={getProductRoute(item)}>
              <img src={item.image} alt={item.imageAlt} loading="lazy" />
              {item.name}
            </Link>
          </Depth>
        ))}
      </div>
      <Link className="ticket" to="/juegos">
        Ver todos los juegos
      </Link>
    </section>
  );
}
export function Snacks() {
  return (
    <section className="scene sweets" id="snacks">
      <h2>El lado más dulce de la fiesta.</h2>
      <div>
        {snacks.map((item) => (
          <Link key={item.id} to={getProductRoute(item)}>
            <img src={item.image} alt={item.imageAlt} loading="lazy" />
            <h3>{item.name}</h3>
            {formatColones(item.price)} por unidad
            <br />
            Mínimo de {item.minimumQuantity} unidades
            <strong>
              Elegir cantidad <i aria-hidden="true" className="bi bi-arrow-up-right" />
            </strong>
          </Link>
        ))}
      </div>
    </section>
  );
}
