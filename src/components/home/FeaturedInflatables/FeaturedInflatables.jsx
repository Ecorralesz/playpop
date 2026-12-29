import Depth from '../Depth';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../../common/ProductCard/ProductCard';
import { getProductsByCategory } from '../../../data/products';
import { formatColones } from '../../../data/pricing';
import { getQuotationUrl } from '../../../config/contact';
import './FeaturedInflatables.css';

const products = getProductsByCategory('inflatable').filter((item) => item.featured);
export default function FeaturedInflatables() {
  const [index, setIndex] = useState(0);
  const product = products[index];
  const move = (step) => setIndex((i) => (i + step + products.length) % products.length);
  return (
    <section id="inflables-destacados" className="scene featured-inflatables">
      <div>
        <h2>Diversión a lo grande.</h2>
        <div className="actions">
          <button aria-label="Inflable anterior" onClick={() => move(-1)}>
            <i className="bi bi-arrow-left" />
          </button>
          <span aria-live="polite">
            {index + 1} / {products.length}
          </span>
          <button aria-label="Inflable siguiente" onClick={() => move(1)}>
            <i className="bi bi-arrow-right" />
          </button>
        </div>
        <p className="mt-4" aria-live="polite">
          {product.name}
          <br />
          <span className="fs-6">
            Precio de referencia {formatColones(product.price)} / {product.rentalHours} horas
          </span>
        </p>
        <a
          className="ticket"
          target="_blank"
          rel="noreferrer"
          href={getQuotationUrl({
            name: product.name,
            hours: product.rentalHours,
            price: product.price,
          })}
        >
          Cotizar por WhatsApp
        </a>
        <Link className="d-block mt-4" to="/inflables">
          Ver todos los inflables
        </Link>
      </div>
      <Depth distance={16}>
        <ProductCard key={product.id} product={product} showDescription={false} />
      </Depth>
    </section>
  );
}
