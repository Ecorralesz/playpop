import PageIntro from '../components/common/PageIntro';
import '../styles/catalogs.css';
import { useState } from 'react';
import { Container } from 'react-bootstrap';
import CardGrid from '../components/common/CardGrid/CardGrid';
import CategoryFilters from '../components/common/CategoryFilters/CategoryFilters';
import ProductCard from '../components/common/ProductCard/ProductCard';
import CatalogQuotationCTA from '../components/catalog/CatalogQuotationCTA/CatalogQuotationCTA';
import { getProductsByCategory } from '../data/products';
import { gameTierLabels } from '../data/pricing';

const filters = [
  { id: 'all', label: 'Todos' },
  ...Object.entries(gameTierLabels).map(([id, label]) => ({ id, label })),
];

function GamesPage() {
  const [tier, setTier] = useState('all');
  const games = getProductsByCategory('game').filter(
    (product) => tier === 'all' || product.tier === tier,
  );
  return (
    <>
      <PageIntro id="games-heading" title="Juegos PlayPop" tone="gold">
        ¿Quién acepta el reto? Elige tus retos favoritos para un alquiler estándar de 3 horas. La
        selección está sujeta a disponibilidad.
      </PageIntro>
      <section className="games-catalog" aria-label="Catálogo de juegos">
        <Container>
          <CategoryFilters
            options={filters}
            value={tier}
            onChange={setTier}
            label="Filtrar juegos"
          />
          <p className="visually-hidden" role="status">
            {games.length} juegos en esta categoría.
          </p>
          <CardGrid columns={2}>
            {games.map((product) => (
              <ProductCard key={product.id} product={product} quote />
            ))}
          </CardGrid>
        </Container>
      </section>
      <CatalogQuotationCTA />
    </>
  );
}
export default GamesPage;
