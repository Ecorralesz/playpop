import CategoryFilters from '../../common/CategoryFilters/CategoryFilters';
import { Container } from 'react-bootstrap';
import EventAlbum from '../../home/GalleryPreview/EventAlbum';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { galleryCategories, getGalleryItemsByCategory } from '../../../data/galleryItems';
import EventPhotoViewer from '../EventPhotoViewer/EventPhotoViewer';
import VideoGalleryCard from '../../videos/VideoGalleryCard';
import VideoViewer from '../../videos/VideoViewer';
import VideoCarousel from '../../videos/VideoCarousel';
import './GalleryGrid.css';

function GalleryGrid() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [collection, setCollection] = useState(null);
  const requestedFilter = searchParams.get('filter');
  const filter = ['photos', 'videos'].includes(requestedFilter) ? requestedFilter : 'all';
  const photoCollections = getGalleryItemsByCategory('photos');
  const videoItems = getGalleryItemsByCategory('videos');

  const selectFilter = (value) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value === 'all') next.delete('filter');
        else next.set('filter', value);
        return next;
      },
      { preventScrollReset: true },
    );
  };

  return (
    <section className="gallery-grid" aria-label="Galería">
      <Container>
        <CategoryFilters
          options={galleryCategories}
          value={filter}
          onChange={selectFilter}
          label="Filtrar galería"
        />
      </Container>
      <Container className="gallery-grid__container">
        <div className="gallery-mosaic" key={filter} data-filter={filter}>
          {filter !== 'videos' && (
            <section className="gallery-grid__section" aria-labelledby="gallery-photos-heading">
              <h2 className="visually-hidden" id="gallery-photos-heading">
                Momentos PlayPop
              </h2>
              <div className="gallery-grid__photos gallery-preview">
                <EventAlbum editorial items={photoCollections} onOpen={setCollection} />
              </div>
            </section>
          )}
          {filter !== 'photos' && (
            <section className="gallery-grid__section" aria-labelledby="gallery-videos-heading">
              <h2 className="visually-hidden" id="gallery-videos-heading">
                PlayPop en Acción
              </h2>
              {filter === 'all' ? (
                <VideoCarousel videos={videoItems} onOpen={setSelectedVideo} />
              ) : (
                <div className="gallery-grid__videos">
                  {videoItems.map((video) => (
                    <VideoGalleryCard
                      featured={video.id === 'video-2'}
                      key={video.id}
                      video={video}
                      onOpen={setSelectedVideo}
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
        {collection && (
          <EventPhotoViewer
            key={collection.id}
            collection={collection}
            onClose={() => setCollection(null)}
          />
        )}
        <VideoViewer
          video={selectedVideo}
          videos={videoItems}
          onSelect={setSelectedVideo}
          onClose={() => setSelectedVideo(null)}
        />
      </Container>
    </section>
  );
}

export default GalleryGrid;
