import { Link } from 'react-router-dom';
import { videos, featuredVideos } from '../../../data/videos';
import VideoCarousel from '../../videos/VideoCarousel';
const reels = [...featuredVideos, ...videos.filter((item) => !featuredVideos.includes(item))];

export default function VideoReels() {
  return (
    <VideoCarousel videos={reels}>
      <div>
        <Link className="video-reels__explore" to="/galeria?filter=videos#gallery-grid-heading">
          <i className="bi bi-film" aria-hidden="true" />
          Explorar todos los videos
          <i className="bi bi-arrow-right" aria-hidden="true" />
        </Link>
      </div>
    </VideoCarousel>
  );
}
