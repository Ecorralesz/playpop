import Depth from '../Depth';
import GalleryCard from '../../common/GalleryCard/GalleryCard';
import logo from '../../../assets/images/playpop-logo.png';
import './GalleryPreview.css';

// Only these approved covers lack a visible PlayPop mark.
const overlayPhotos = new Set(['diversion-01', 'inolvidables-01']);
const logoBadge = <img src={logo} alt="" loading="lazy" />;

function previewItem(item) {
  const cover = item.photos.find((photo) => photo.image === item.image);
  return overlayPhotos.has(cover?.id) ? { ...item, badge: logoBadge } : item;
}

export default function EventAlbum({ items, onOpen, editorial = false }) {
  const album = (
    <div className="album">
      {items.map((item, index) => (
        <GalleryCard
          editorial={editorial}
          priority={editorial && index === 0}
          key={item.id}
          item={previewItem(item)}
          onOpen={() => onOpen(item)}
        />
      ))}
    </div>
  );
  return editorial ? album : <Depth distance={14}>{album}</Depth>;
}
