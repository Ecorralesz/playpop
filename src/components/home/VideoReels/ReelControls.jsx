import './VideoReels.css';
export default function ReelControls({ reels, index, select, trackId, viewer = false }) {
  return (
    <div className="video-reels__progress" role="group" aria-label="Elegir video">
      <button
        type="button"
        aria-controls={trackId}
        className="video-reels__arrow"
        aria-label={viewer ? 'Video anterior' : 'Videos anteriores'}
        onClick={() => select((index - 1 + reels.length) % reels.length)}
      >
        <i className="bi bi-arrow-left" aria-hidden="true" />
      </button>
      <div className="video-reels__segments">
        {reels.map((video, i) => (
          <button
            key={video.id}
            className="video-reels__dot"
            aria-label={`Video ${i + 1}: ${video.title}`}
            aria-current={i === index ? 'true' : undefined}
            onClick={() => select(i)}
          />
        ))}
      </div>
      <span className="video-reels__counter" aria-hidden="true">
        {String(index + 1).padStart(2, '0')} / {String(reels.length).padStart(2, '0')}
      </span>
      <button
        type="button"
        aria-controls={trackId}
        className="video-reels__arrow"
        aria-label={viewer ? 'Video siguiente' : 'Videos siguientes'}
        onClick={() => select((index + 1) % reels.length)}
      >
        <i className="bi bi-arrow-right" aria-hidden="true" />
      </button>
    </div>
  );
}
