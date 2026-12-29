import PageIntro from '../../common/PageIntro';
import gallery from '../../../data/galleryPreviewItems';
import GalleryNotice from '../GalleryNotice/GalleryNotice';
import './GalleryPageHero.css';

const eventPhoto = gallery
  .flatMap((item) => item.photos)
  .find((photo) => photo.id === 'diversion-02');

export default function GalleryPageHero() {
  return (
    <PageIntro
      id="gallery-page-heading"
      title="Así se vive PlayPop"
      photo={eventPhoto}
      notice={<GalleryNotice />}
    />
  );
}
