import { Link } from 'react-router-dom';
import { GENERAL_QUOTATION_URL } from '../../config/contact';
import Depth from '../home/Depth';

export default function PageIntro({ id, title, children, tone = 'purple', photo, notice }) {
  return (
    <section className="page-intro" data-tone={tone} aria-labelledby={id}>
      {photo && (
        <div className="page-intro__photo" aria-hidden="true">
          <Depth distance={26}>
            <img
              src={photo.image}
              alt=""
              width={photo.width}
              height={photo.height}
              fetchPriority="high"
            />
          </Depth>
        </div>
      )}
      <div className="container">
        <h1 id={id}>{title}</h1>
        {children && <p>{children}</p>}
        {notice}
        <div className="page-intro__actions">
          <a className="pop-action" href={GENERAL_QUOTATION_URL} target="_blank" rel="noreferrer">
            <i className="bi bi-whatsapp" aria-hidden="true" />
            Cotizar por WhatsApp
            <span className="visually-hidden"> (abre en una nueva pestaña)</span>
          </a>
          <Link to="/">Volver al inicio</Link>
        </div>
      </div>
    </section>
  );
}
