import CatalogQuote from '../CatalogQuote';
import { Link } from 'react-router-dom';
import { formatColones, gameTierLabels } from '../../../data/pricing';
import { getProductRoute } from '../../../data/products';

import InflatableFlipCard from './InflatableFlipCard';
import './ProductCard.css';

function ProductCard({ product, showDescription = true, quote = false, action = 'Ver detalles' }) {
  const { image, imageAlt, price, rentalHours } = product;
  const name = product.catalogName ?? product.name;
  const isInflatable = product.category === 'inflatable';
  const className = `product-card${product.imageFit === 'contain' ? ' product-card--contain' : ''}`;
  const link = (
    <Link
      className="product-card__link"
      to={getProductRoute(product)}
      aria-label={`${action} de ${name}`}
    >
      {action}
      <i className="bi bi-arrow-right" aria-hidden="true" />
    </Link>
  );

  const detailsLink = quote ? (
    <div className="catalog-actions">
      {link}
      <CatalogQuote item={product} />
    </div>
  ) : (
    link
  );
  const front = (
    <>
      <div className="product-card__media">
        {image ? (
          <img className="product-card__image" src={image} alt={imageAlt} loading="lazy" />
        ) : (
          <div className="product-card__placeholder" aria-hidden="true">
            <i className="bi bi-stars product-card__placeholder-star" />
            <i className="bi bi-balloon product-card__placeholder-balloon" />
            <i className="bi bi-image product-card__placeholder-icon" />
          </div>
        )}
      </div>
      <div className="product-card__body">
        <h3 className="product-card__name">{name}</h3>
        <p className="product-card__description">
          <strong className="product-card__price">{formatColones(price)}</strong>
          <span className="product-card__duration">
            {rentalHours
              ? ` / ${rentalHours} horas`
              : product.priceUnit
                ? ` ${product.priceUnit}`
                : ''}
          </span>
        </p>
        {!isInflatable && showDescription && product.description && <p>{product.description}</p>}
        {product.tier && (
          <p>
            <strong>{gameTierLabels[product.tier]}</strong>
          </p>
        )}
        {product.minimumQuantity && (
          <p className="text-muted">Mínimo: {product.minimumQuantity} unidades.</p>
        )}
        {product.preparation && <p className="text-muted">{product.preparation}</p>}
        {detailsLink}
      </div>
    </>
  );

  return isInflatable ? (
    <InflatableFlipCard className={className} product={product} detailsLink={detailsLink}>
      {front}
    </InflatableFlipCard>
  ) : (
    <article className={className}>{front}</article>
  );
}

export default ProductCard;
