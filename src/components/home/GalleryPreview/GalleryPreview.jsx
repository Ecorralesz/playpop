import EventAlbum from './EventAlbum';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import EventPhotoViewer from '../../gallery/EventPhotoViewer/EventPhotoViewer';
import gallery from '../../../data/galleryPreviewItems';
export default function GalleryPreview() {
  const [collection, open] = useState(null);
  return (
    <section className="scene gallery-preview">
      <h2>Momentos PlayPop</h2>
      <EventAlbum items={gallery} onOpen={open} />
      <Link className="ticket" to="/galeria">
        Ver galería completa
      </Link>
      {collection && (
        <EventPhotoViewer key={collection.id} collection={collection} onClose={() => open(null)} />
      )}
    </section>
  );
}
