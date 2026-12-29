import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getProductBySlug } from '../data/products';
import { getPackageBySlug } from '../data/packages';
import gallery from '../data/galleryPreviewItems';

const pages = new Map([
  [
    '/',
    [
      'Alquiler de inflables y juegos en Costa Rica',
      'Alquila inflables y juegos para tu fiesta en Costa Rica. Explora paquetes, palomitas y algodón de azúcar y pide tu cotización por WhatsApp.',
    ],
  ],
  [
    '/inflables',
    [
      'Alquiler de inflables en Costa Rica',
      'Compara inflables, dimensiones y precios por duración para tu fiesta.',
    ],
  ],
  [
    '/juegos',
    [
      'Alquiler de juegos para fiestas',
      'Descubre juegos estándar y premium y consulta sus precios y edades recomendadas.',
    ],
  ],
  [
    '/paquetes',
    [
      'Paquetes de inflables y juegos',
      'Compara los inflables, juegos y servicios incluidos en cada paquete.',
    ],
  ],
  [
    '/servicios',
    [
      'Servicios para fiestas en Costa Rica',
      'Explora los servicios de PlayPop y cotiza snacks para tu fiesta.',
    ],
  ],
  [
    '/galeria',
    [
      'Fotos y videos de eventos',
      'Mira fotos y videos de los inflables y juegos de PlayPop en eventos.',
    ],
  ],
  [
    '/contacto',
    [
      'Contacto y cotizaciones',
      'Contacta a PlayPop para consultar precios, transporte y disponibilidad para tu evento.',
    ],
  ],
  ['/carrito', ['Carrito', 'Consulta el carrito de PlayPop.']],
]);
function metadata(path) {
  const page = pages.get(path.toLowerCase());
  if (page) return page;
  const match = path.match(/^\/(paquetes|juegos|inflables|snacks)\/([^/]+)$/i);
  if (match) {
    const [, section, slug] = match;
    const pack = section.toLowerCase() === 'paquetes';
    const item = pack ? getPackageBySlug(slug) : getProductBySlug(slug);
    if (item)
      return [
        pack ? 'Paquete ' + item.name : item.name,
        item.category === 'snack'
          ? `Consulta el precio por unidad y calcula el subtotal de ${item.name} para tu evento.`
          : `Consulta los detalles de ${item.name} y pide una cotización para tu fiesta en Costa Rica.`,
        item.image,
        item.imageAlt,
      ];
  }
  return [
    'Página no encontrada',
    'Explora los inflables, juegos y paquetes de PlayPop para encontrar lo que buscas.',
  ];
}
function setMeta(attribute, key, value) {
  let tag = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.append(tag);
  }
  tag.content = value;
}
export default function RouteMetadata() {
  const { pathname } = useLocation();
  useEffect(() => {
    const [name, description, image, alt] = metadata(pathname.replace(/\/+$/, '') || '/');
    document.title = name + ' | PlayPop';
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', document.title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:image', image || gallery[0].image);
    setMeta('property', 'og:image:alt', alt || gallery[0].imageAlt);
  }, [pathname]);
  return null;
}
