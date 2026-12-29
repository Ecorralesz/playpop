import { Modal } from 'react-bootstrap';
import VideoPlayer from './VideoPlayer';
import { getAdjacentVideo } from '../../utils/videoPlayback';
import ReelControls from '../home/VideoReels/ReelControls';

function VideoViewer({ video, videos = [], onSelect, onClose }) {
  const story = video?.story;
  const index = videos.findIndex((item) => item.id === video?.id);
  const hasNavigation = index >= 0 && videos.length > 1 && Boolean(onSelect);
  const navigate = (direction) => {
    const next = getAdjacentVideo(videos, video?.id, direction);
    if (next) onSelect(next);
  };

  return (
    <Modal
      show={Boolean(video)}
      onHide={onClose}
      centered
      className="cinema"
      scrollable
      aria-labelledby="video-viewer-title"
      onKeyDown={(event) => {
        if (!hasNavigation || event.altKey || event.ctrlKey || event.metaKey) return;
        // Leave native seeking, volume, and form keyboard controls intact.
        if (event.target.closest?.('video, input, textarea, select')) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          navigate(event.key === 'ArrowRight' ? 1 : -1);
        }
      }}
    >
      <Modal.Header closeButton closeLabel="Cerrar video">
        <div>
          <span className="cinema__eyebrow">MOMENTOS PLAYPOP</span>
          <Modal.Title as="h2" id="video-viewer-title" aria-live="polite">
            {story ? (
              <>
                {story.lead} <span>{story.accent}</span>
              </>
            ) : (
              video?.title
            )}
          </Modal.Title>
          {story && <p className="cinema__caption">{story.caption}</p>}
        </div>
      </Modal.Header>
      <Modal.Body className="playpop-video-viewer">
        {video && <VideoPlayer video={video} startOnOpen />}
        {video && hasNavigation && (
          <div className="video-reels">
            <ReelControls
              viewer
              reels={videos}
              index={index}
              select={(next) => onSelect(videos[next])}
            />
            <span className="visually-hidden" role="status">
              {index + 1} de {videos.length}. {video.title}
            </span>
          </div>
        )}
      </Modal.Body>
    </Modal>
  );
}

export default VideoViewer;
