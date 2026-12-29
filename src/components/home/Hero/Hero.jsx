import { useEffect, useRef } from 'react';
import { useScroll } from 'motion/react';
import InteractivePopi from '../../common/InteractivePopi/InteractivePopi';
import gallery from '../../../data/galleryPreviewItems';
import { GENERAL_QUOTATION_URL } from '../../../config/contact';
import './Hero.css';

const photos = gallery.flatMap((item) => item.photos);
const photo = (id) => photos.find((item) => item.id === id) ?? photos[0];
const cover = photo('diversion-02');
const clamp = (n) => Math.max(0, Math.min(1, n));

// Measure the untransformed letter only on layout changes, never during scroll.
function useAperture(track, stage, letter) {
  const { scrollYProgress } = useScroll({ target: track, offset: ['start 92px', 'end end'] });
  useEffect(() => {
    const scene = stage.current;
    const accent = letter.current;
    const media = window.matchMedia(
      '(prefers-reduced-motion: no-preference) and (min-height: 540px)',
    );
    let unsubscribe;
    let x, y, radius, reach, shortSide;
    let visible = !window.IntersectionObserver;
    function paint(value) {
      const t = clamp(value / 0.94);
      scene.toggleAttribute('data-opening', t <= 0.51);
      const expansion = t * t * (3 - 2 * t);
      scene.style.setProperty('--travel', t);
      scene.style.setProperty('--depart', clamp(t * 1.65));
      scene.style.setProperty('--land', clamp((t - 0.51) / 0.39));
      // Start with a miniature view inside the Ó, then let the photo fill the mask.
      const size = radius + expansion * reach;
      const zoom = clamp((size * 3) / shortSide);
      const offset = (1 - expansion) * (1 - zoom);
      scene.style.setProperty(
        '--photo-depth',
        `translate(${(x - 50) * offset}%,${(y - 50) * offset}%) scale(${0.19 + 0.81 * zoom})`,
      );
      scene.style.setProperty(
        '--aperture',
        `circle(${size}px at ${x + (50 - x) * expansion}% ${y + (50 - y) * expansion}%)`,
      );
    }
    function measure() {
      let left = accent.offsetWidth / 2,
        top = accent.offsetHeight / 2;
      for (let el = accent; el && el !== scene; el = el.offsetParent) {
        left += el.offsetLeft;
        top += el.offsetTop;
      }
      x = (100 * left) / scene.clientWidth;
      y = (100 * top) / scene.clientHeight;
      shortSide = Math.min(scene.clientWidth, scene.clientHeight);
      reach = Math.hypot(scene.clientWidth, scene.clientHeight) * 0.73;
      radius = accent.offsetWidth * 0.265;
      paint(scrollYProgress.get());
    }
    const resize = new ResizeObserver(measure);
    function sync() {
      unsubscribe?.();
      resize.disconnect();
      if (!media.matches || !visible) return;
      measure();
      resize.observe(scene);
      resize.observe(accent);
      unsubscribe = scrollYProgress.on('change', paint);
    }
    const observer =
      window.IntersectionObserver &&
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      });
    observer?.observe(scene);
    sync();
    media.addEventListener('change', sync);
    return () => {
      observer?.disconnect();
      unsubscribe?.();
      resize.disconnect();
      media.removeEventListener('change', sync);
    };
  }, [stage, letter, scrollYProgress]);
}

function WindowPhoto({ id, priority = false }) {
  return (
    <img
      className="hero__slice"
      src={photo(id).image}
      alt=""
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
    />
  );
}

export default function Hero() {
  const track = useRef(null);
  const stage = useRef(null);
  const letter = useRef(null);
  useAperture(track, stage, letter);
  return (
    <section ref={track} className="hero" aria-labelledby="hero-heading">
      <div className="hero__stage" ref={stage}>
        <h1 id="hero-heading" aria-label="¡Que empiece la diversión!">
          <span className="hero__first">
            <b>¡Que</b>
            <WindowPhoto id="celebraciones-02" priority />
          </span>{' '}
          <span className="hero__second">
            <WindowPhoto id="momentos-01" />
            <b>empiece</b>
          </span>{' '}
          <span className="hero__last">
            <b>la</b>{' '}
            <b>
              diversi
              <span ref={letter} className="hero__letter">
                ó
              </span>
              n!
            </b>
          </span>
        </h1>
        <div className="hero__host">
          <div>
            <span className="hero__greeting">¡Hola! Soy Popi.</span>
            <InteractivePopi />
          </div>
        </div>
        <div className="actions">
          <a className="ticket" href={GENERAL_QUOTATION_URL} target="_blank" rel="noreferrer">
            <i className="bi bi-whatsapp" aria-hidden="true" /> Cotizar por WhatsApp
          </a>
          <a href="#explorar">
            Explorar PlayPop <i className="bi bi-arrow-down" aria-hidden="true" />
          </a>
        </div>
        <div className="hero__window">
          <img
            className="hero__image"
            src={cover.image}
            alt={cover.imageAlt}
            width={cover.width}
            height={cover.height}
            fetchPriority="high"
          />
        </div>
        <div className="hero__landing">
          <h2>Salta</h2>
          <a href="#inflables-destacados">
            Ver inflables <i className="bi bi-arrow-down" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
