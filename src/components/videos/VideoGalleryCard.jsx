import VideoPoster from './VideoPoster';

function VideoGalleryCard({ video, onOpen, featured }) {
  return (
    <button
      className="video-gallery-card"
      type="button"
      onClick={() => onOpen(video)}
      aria-label={`Ver video: ${video.title}`}
    >
      <VideoPoster video={video} featured={featured} />
    </button>
  );
}

export default VideoGalleryCard;
