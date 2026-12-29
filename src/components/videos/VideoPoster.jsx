export default function VideoPoster({ video, featured }) {
  return (
    <span className="video-gallery-card__visual">
      <img
        src={video.poster}
        alt=""
        loading={featured ? 'eager' : 'lazy'}
        width={video.posterWidth}
        height={video.posterHeight}
      />
      <i className="video-gallery-card__play bi bi-play-fill" aria-hidden="true" />
      <span className="video-gallery-card__title">{video.title}</span>
    </span>
  );
}
