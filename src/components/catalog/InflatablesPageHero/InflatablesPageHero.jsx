import PageIntro from '../../common/PageIntro';
import gallery from '../../../data/galleryPreviewItems';
export default function InflatablesPageHero() {
  return (
    <PageIntro
      id="inflatables-page-heading"
      title="¡A saltar!"
      photo={gallery.flatMap((item) => item.photos).find((photo) => photo.id === 'momentos-03')}
    >
      Elige tu inflable y cuéntanos dónde será la fiesta. Te confirmamos la disponibilidad, el
      transporte y las condiciones de instalación.
    </PageIntro>
  );
}
