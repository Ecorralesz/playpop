import { useEffect, useRef, useState } from 'react';
import directions from '../../../assets/images/playpop/mascot/popper-directional.webp';
import reactions from '../../../assets/images/playpop/mascot/popper-reactions.webp';
import './InteractivePopi.css';

// Clockwise from east, in sheet indices.
const sectors = [5, 8, 7, 6, 3, 0, 1, 2];

function directionAt({ clientX, clientY }, { left, top, width, height }) {
  const x = clientX - left - width / 2;
  const y = clientY - top - height / 2;
  if (Math.hypot(x, y) <= width * 0.14) return 4;
  return sectors[(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8];
}

export default function InteractivePopi() {
  const button = useRef(null);
  const direction = useRef(4);
  const next = useRef(0);
  const timer = useRef(null);
  const [frame, setFrame] = useState(4);
  const [reaction, setReaction] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sheet = new window.Image();
    sheet.onload = () => setReady(true);
    sheet.src = reactions;
    return () => {
      sheet.onload = null;
      clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    const node = button.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = !window.IntersectionObserver;
    let pending = null;
    let pointer;
    function update() {
      pending = null;
      const index = directionAt(pointer, node.getBoundingClientRect());
      if (direction.current === index) return;
      direction.current = index;
      if (timer.current === null) setFrame(index);
    }
    function track(event) {
      if (event.pointerType === 'touch') return;
      pointer = event;
      if (pending === null) pending = window.requestAnimationFrame(update);
    }
    function stop() {
      window.removeEventListener('pointermove', track);
      if (pending !== null) window.cancelAnimationFrame(pending);
      pending = null;
    }
    function sync() {
      stop();
      if (motion.matches) {
        direction.current = 4;
        setFrame(4);
      } else if (visible) window.addEventListener('pointermove', track, { passive: true });
    }
    const observer =
      window.IntersectionObserver &&
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      });
    observer?.observe(node);
    motion.addEventListener('change', sync);
    sync();
    return () => {
      observer?.disconnect();
      motion.removeEventListener('change', sync);
      stop();
    };
  }, []);

  function greet() {
    clearTimeout(timer.current);
    setReaction(next.current);
    next.current = (next.current + 1) % 9;
    timer.current = setTimeout(() => {
      timer.current = null;
      setFrame(direction.current);
      setReaction(null);
    }, 1100);
  }

  const active = reaction !== null;
  const index = reaction ?? frame;
  return (
    <button
      ref={button}
      type="button"
      className="popi-host"
      aria-label="Saluda a Popi"
      disabled={!ready}
      onClick={greet}
    >
      <span
        key={reaction ?? 'direction'}
        aria-hidden="true"
        className={active ? 'popi-host__reaction' : undefined}
        style={{
          backgroundImage: `url("${active ? reactions : directions}")`,
          backgroundPosition: `${(index % 3) * 50}% ${Math.floor(index / 3) * 50}%`,
          // The supplied left poses face right.
          transform: !active && index % 3 === 0 ? 'scaleX(-1)' : undefined,
        }}
      />
    </button>
  );
}
