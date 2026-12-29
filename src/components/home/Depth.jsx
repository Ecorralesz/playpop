import { useRef, useSyncExternalStore } from 'react';
import { useScroll, useMotionValueEvent, useTransform, useReducedMotion } from 'motion/react';

const query = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';
function subscribe(onChange) {
  const media = window.matchMedia(query);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}
const enabled = () => window.matchMedia(query).matches;
const staticView = () => false;

// Keep the measurement target stationary and the flip rotor independent.
function Movement({ target, layer, distance }) {
  const { scrollYProgress } = useScroll({ target, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [distance, -distance]);
  useMotionValueEvent(y, 'change', (value) => {
    if (layer.current) layer.current.style.setProperty('transform', `translateY(${value}px)`);
  });
  return null;
}

export default function Depth({ children, distance }) {
  const target = useRef(null);
  const layer = useRef(null);
  const reduced = useReducedMotion();
  const desktop = useSyncExternalStore(subscribe, enabled, staticView);
  return (
    <div ref={target}>
      <div ref={layer} className="depth">
        {children}
      </div>
      {desktop && !reduced && <Movement target={target} layer={layer} distance={distance} />}
    </div>
  );
}
