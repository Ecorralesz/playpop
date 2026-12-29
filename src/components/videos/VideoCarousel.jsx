import { flushSync } from 'react-dom';
import { useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import VideoPoster from './VideoPoster';
import VideoPlayer from './VideoPlayer';
import ReelControls from '../home/VideoReels/ReelControls';
import './VideoCarousel.css';
const transition = { duration: 0.38, ease: [0.22, 0.75, 0.25, 1] };

export default function VideoCarousel({ videos: reels, onOpen, children }) {
  const [index, setIndex] = useState(0);
  const player = useRef(null);
  const focusPlayer = useRef(false);
  const reduced = useReducedMotion();

  const trackId = useId();
  const touch = useRef(null);
  const wrap = (index) => (index + reels.length) % reels.length;
  function swipe(event) {
    const start = touch.current;
    touch.current = null;
    if (!start || event.touches.length) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > Math.max(45, Math.abs(end.clientY - start.clientY)))
      select(wrap(index + (dx < 0 ? 1 : -1)));
  }
  function setPlayer(node) {
    player.current = node;
    if (node && focusPlayer.current) {
      focusPlayer.current = false;
      node.focus({ preventScroll: true });
    }
  }
  function select(next, restoreFocus = false) {
    if (next === index) return;

    focusPlayer.current = restoreFocus;
    setIndex(next);
  }

  function playPoster(position) {
    // Mount the selected player before leaving the click's user activation.
    if (position !== index) flushSync(() => select(position, true));
    if (onOpen) onOpen(reels[position]);
    else player.current?.playMuted();
  }

  function handleKey(event) {
    if (event.target.closest('video') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next = wrap(index + (event.key === 'ArrowLeft' ? -1 : 1));
    const dots = event.currentTarget.querySelectorAll('.video-reels__dot');
    if (event.target.matches('.video-reels__dot')) dots[next].focus();
    select(next, Boolean(event.target.closest('article')));
  }

  // The gallery defers playback to the modal. The homepage keeps its inline player.
  const Root = onOpen ? 'div' : 'section';
  return (
    <Root
      className={onOpen ? 'video-carousel video-reels' : 'scene video-reels'}
      aria-labelledby={onOpen ? 'gallery-videos-heading' : 'reels-title'}
      aria-roledescription="carrusel"
      onKeyDown={handleKey}
    >
      {!onOpen && <h2 id="reels-title">Mira la diversión en acción.</h2>}
      <div className="video-reels__stage">
        <div
          id={onOpen ? trackId : undefined}
          className="video-reels__track"
          role={onOpen ? 'region' : undefined}
          tabIndex={onOpen ? 0 : undefined}
          aria-label={onOpen ? 'Carrusel de videos PlayPop en Acción' : undefined}
          onTouchStart={
            onOpen
              ? (event) => {
                  touch.current = event.touches[0];
                }
              : undefined
          }
          onTouchEnd={onOpen ? swipe : undefined}
        >
          {[-1, 0, 1].map((offset) => {
            const position = wrap(index + offset);
            const video = reels[position];
            const active = offset === 0;
            return (
              <article key={video.id} className="video-reels__card" data-featured={active}>
                <motion.div
                  className="video-reels__frame"
                  layout={!reduced}
                  transition={reduced ? { duration: 0 } : transition}
                >
                  {active && !onOpen ? (
                    <VideoPlayer ref={setPlayer} video={video} />
                  ) : (
                    <button
                      className="video-reels__poster"
                      ref={active ? setPlayer : undefined}
                      aria-label={`${onOpen ? 'Ver' : 'Reproducir'} video: ${video.title}`}
                      onClick={() => playPoster(position)}
                    >
                      {onOpen ? (
                        <VideoPoster video={video} />
                      ) : (
                        <>
                          <img src={video.poster} alt="" loading="lazy" width="360" height="640" />
                          <i className="bi bi-play-fill" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  )}
                </motion.div>
                {!onOpen && <h3>{video.title}</h3>}
              </article>
            );
          })}
        </div>
        <ReelControls
          reels={reels}
          index={index}
          select={select}
          trackId={onOpen ? trackId : undefined}
        />
      </div>
      <span className="visually-hidden" aria-live="polite">
        {index + 1} de {reels.length}: {reels[index].title}
      </span>
      {children}
    </Root>
  );
}
