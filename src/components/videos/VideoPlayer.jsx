import { useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { createVideoPlaybackSession, pauseOtherVideos } from '../../utils/videoPlayback';
import './Videos.css';

function VideoPlayer({ video, startOnOpen = false, ref }) {
  const withSound = startOnOpen && video.audioEnabled === true;
  const playerRef = useRef(null);
  const sessionRef = useRef(null);
  const [status, setStatus] = useState('idle');

  useLayoutEffect(() => {
    const session = createVideoPlaybackSession(playerRef.current, setStatus);
    sessionRef.current = session;
    if (startOnOpen) session.play({ withSound });
    return () => {
      session.stop();
      sessionRef.current = null;
    };
  }, [video.src, startOnOpen, withSound]);

  useImperativeHandle(
    ref,
    () => ({
      focus: (options) => playerRef.current.focus(options),
      playMuted: () => sessionRef.current?.play({ withSound: false }),
    }),
    [],
  );

  function playInline() {
    playerRef.current.focus({ preventScroll: true });
    sessionRef.current?.play({ withSound: false });
  }

  return (
    <div className="playpop-video-player">
      <video
        ref={playerRef}
        data-playpop-video
        className="playpop-video-player__media"
        controls
        tabIndex={0}
        playsInline
        muted={!withSound}
        preload="none"
        poster={video.poster}
        src={video.src}
        aria-label={video.title}
        onPlay={(event) => {
          if (event.currentTarget.paused) return;
          pauseOtherVideos(event.currentTarget);
          setStatus('starting');
        }}
        onPlaying={(event) => {
          if (!event.currentTarget.paused) setStatus('playing');
        }}
        onPause={(event) => {
          if (event.currentTarget.paused) setStatus('paused');
        }}
        onEnded={() => setStatus('ended')}
        onError={() => setStatus('failed')}
      >
        Tu navegador no admite videos HTML5.
      </video>
      {!startOnOpen && !['starting', 'playing'].includes(status) && (
        <button
          type="button"
          className="inline-play"
          aria-label={`Reproducir video: ${video.title}`}
          onClick={playInline}
        >
          <i className="bi bi-play-fill" aria-hidden="true" />
        </button>
      )}
      {startOnOpen && status === 'blocked' && (
        <div className="playpop-video-player__retry">
          <p role="status">El navegador no pudo iniciar la reproducción. Pulsa Reproducir video.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              playerRef.current.focus({ preventScroll: true });
              sessionRef.current?.play({ withSound: !playerRef.current.muted });
            }}
            aria-label={`Reproducir video: ${video.title}`}
          >
            <i className="bi bi-play-fill me-2" aria-hidden="true" />
            Reproducir video
          </button>
        </div>
      )}
      {(status === 'failed' || (!startOnOpen && status === 'blocked')) && (
        <span className="playback-notice" role="status">
          No se pudo iniciar el video. Inténtalo de nuevo.
        </span>
      )}
    </div>
  );
}
export default VideoPlayer;
