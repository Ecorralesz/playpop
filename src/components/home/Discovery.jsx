import { useState } from 'react';
import { Link } from 'react-router-dom';
import gallery from '../../data/galleryPreviewItems';
import { getProductsByCategory } from '../../data/products';

const choices = [
  ['Inflables', '/inflables', gallery[1]],
  ['Juegos', '/juegos', getProductsByCategory('game')[0]],
  ['Paquetes', '/paquetes', gallery[3]],
  ['Snacks', '#snacks', getProductsByCategory('snack')[0]],
];

export default function Discovery() {
  const [active, setActive] = useState(0);
  return (
    <section id="explorar" className="scene discovery">
      <h2>¿Cómo quieres celebrar?</h2>
      <div className="choices">
        {choices.map(([label, to, item], i) => {
          const Tag = to.startsWith('#') ? 'a' : Link;
          return (
            <Tag
              key={label}
              {...(Tag === Link ? { to } : { href: to })}
              data-active={active === i}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
            >
              <img src={item.image} alt="" loading="lazy" />
              {label}
              <i aria-hidden="true" className="bi bi-arrow-up-right" />
            </Tag>
          );
        })}
      </div>
    </section>
  );
}
