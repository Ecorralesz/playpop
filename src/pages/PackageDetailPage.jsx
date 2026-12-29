import { packageSnacks, courtesyNotice } from '../components/packages/packageSummary';
import { Col, Container, Row } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { getQuotationUrl } from '../config/contact';
import { businessRules } from '../data/businessRules';
import { getPackageBySlug } from '../data/packages';
import { formatColones } from '../data/pricing';
import { getGamesByTier, getProductsByIds } from '../data/products';
import '../components/packages/PackageDetail/PackageDetail.css';

const valueOrConfirm = (value) => value || 'Por confirmar';

function PackageDetailPage() {
  const { slug } = useParams();
  const packageData = getPackageBySlug(slug);

  if (!packageData) {
    return (
      <Container className="py-5">
        <h1>Paquete no encontrado</h1>
        <p>La información de este paquete está por confirmar.</p>
        <Link to="/paquetes">Volver a paquetes</Link>
      </Container>
    );
  }

  const inflatables = getProductsByIds(packageData.inflatableIds);
  const snacks = packageSnacks(packageData);
  const quoteUrl = getQuotationUrl({
    name: packageData.name,
    hours: packageData.rentalHours,
    price: packageData.price,
    isPackage: true,
    includedSnacks: snacks,
  });

  return (
    <section className="package-detail">
      <Container>
        <Link className="detail-return" to="/paquetes">
          <i className="bi bi-arrow-left" aria-hidden="true" /> Volver a paquetes
        </Link>
        <p className="package-detail__eyebrow">{valueOrConfirm(packageData.badge)}</p>
        <h1>{valueOrConfirm(packageData.name)}</h1>
        <p className="package-detail__intro">{valueOrConfirm(packageData.shortDescription)}</p>

        <dl className="package-detail__facts">
          <div>
            <dt>Precio de referencia</dt>
            <dd className="fw-bold fs-4">
              {packageData.priceLabel ?? formatColones(packageData.price, 'Consultar')}
            </dd>
          </div>
          <div>
            <dt>Duración</dt>
            <dd>
              {packageData.rentalHours ? `${packageData.rentalHours} horas` : 'Por confirmar'}
            </dd>
          </div>
          <div>
            <dt>Instalación y retiro</dt>
            <dd>{packageData.installationIncluded ? 'Incluidos' : 'Por confirmar'}</dd>
          </div>
        </dl>

        <a
          className="package-detail__whatsapp"
          href={quoteUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`Cotizar ${packageData.name} por WhatsApp`}
        >
          <i className="bi bi-whatsapp" aria-hidden="true" /> Cotizar por WhatsApp
        </a>
        <Row className="g-4">
          <Col lg={7}>
            <h2>Inflables incluidos</h2>
            {inflatables.length ? (
              <div className="package-detail__inflatables">
                {inflatables.map((product) => (
                  <article key={product.id}>
                    <img
                      className={
                        product.imageFit === 'contain'
                          ? 'package-detail__image--contain'
                          : undefined
                      }
                      loading={inflatables[0] === product ? 'eager' : 'lazy'}
                      src={product.image}
                      alt={product.imageAlt}
                    />
                    <h3>
                      {product.name} {product.dimensions ? `· ${product.dimensions}` : ''}
                    </h3>
                  </article>
                ))}
              </div>
            ) : (
              <p>Por confirmar</p>
            )}

            <h2>Contenido del paquete</h2>
            <ul className="package-detail__features">
              {packageData.features?.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
              {snacks.map((label) => (
                <li key={label}>
                  <strong>{label}</strong>
                </li>
              ))}
            </ul>
            {packageData.details?.map((detail) => (
              <p key={detail}>{detail}</p>
            ))}
          </Col>
          <Col lg={5}>
            <aside className="package-detail__options">
              <h2>Opciones de juegos</h2>
              {packageData.requiresGameApproval ? (
                <p>PlayPop debe aprobar un juego adecuado según la edad de los participantes.</p>
              ) : (
                <>
                  {packageData.courtesyGameCount > 0 && (
                    <>
                      <h3>Cortesía ({packageData.courtesyGameCount})</h3>
                      <p>{courtesyNotice}</p>
                    </>
                  )}
                  {packageData.premiumGameCount > 0 && (
                    <>
                      <h3>Premium ({packageData.premiumGameCount})</h3>
                      <p>
                        {getGamesByTier('premium')
                          .map(({ name }) => name)
                          .join(', ')}
                        . Selección sujeta a disponibilidad.
                      </p>
                    </>
                  )}
                  {packageData.premiumGameCount == null && (
                    <p>Consulta las opciones y cantidades con PlayPop.</p>
                  )}
                </>
              )}
              <p>{businessRules.reservation.notice}</p>
              <p>
                <i className="bi bi-truck" aria-hidden="true" />{' '}
                {businessRules.transportation.notice}
              </p>
              <p>
                <strong>Reservación:</strong> {businessRules.reservation.deposit}
              </p>
              <p>
                <strong>Saldo:</strong> {businessRules.reservation.balance}
              </p>
            </aside>
          </Col>
        </Row>
      </Container>
    </section>
  );
}

export default PackageDetailPage;
