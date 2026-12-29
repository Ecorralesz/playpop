import video1 from '../assets/videos/playpop/WhatsApp Video 2026-10-12 at 7.55.07 PM.mp4';
import video2 from '../assets/videos/playpop/WhatsApp Video 2026-10-12 at 7.55.09 PM.mp4';
import video3 from '../assets/videos/playpop/WhatsApp Video 2026-10-12 at 7.55.12 PM.mp4';
import video4 from '../assets/videos/playpop/WhatsApp Video 2026-10-12 at 7.55.19 PM.mp4';
import video5 from '../assets/videos/playpop/WhatsApp Video 2026-10-12 at 7.55.31 PM.mp4';
import video6 from '../assets/videos/playpop/WhatsApp Video 2026-10-12 at 7.55.38 PM.mp4';
import poster1 from '../assets/images/video-posters/playpop-video-1.jpg';
import poster2 from '../assets/images/video-posters/playpop-video-2.jpg';
import poster3 from '../assets/images/video-posters/playpop-video-3.jpg';
import poster4 from '../assets/images/video-posters/playpop-video-4.jpg';
import poster5 from '../assets/images/video-posters/playpop-video-5.jpg';
import poster6 from '../assets/images/video-posters/playpop-video-6.jpg';

export const videos = [
  {
    id: 'video-1',
    story: { lead: '¡Que viva el', accent: 'color!', caption: 'Cada rincón invita a jugar.' },
    title: 'Un espacio lleno de color',
    src: video1,
    poster: poster1,
    posterWidth: 576,
    posterHeight: 768,
    audioEnabled: false,
  },
  {
    id: 'video-2',
    story: {
      lead: '¡Otra vez al',
      accent: 'tobogán!',
      caption: 'Sube, deslízate y vuelve por más.',
    },
    title: 'Diversión en el tobogán',
    src: video2,
    poster: poster2,
    posterWidth: 576,
    posterHeight: 1024,
    audioEnabled: false,
  },
  {
    id: 'video-3',
    story: {
      lead: '¡Un mar de',
      accent: 'diversión!',
      caption: 'Mil colores en la piscina de bolas.',
    },
    title: 'Diversión en la piscina de bolas',
    src: video3,
    poster: poster3,
    posterWidth: 576,
    posterHeight: 1024,
    audioEnabled: false,
  },
  {
    id: 'video-4',
    story: { lead: '¡Es tu', accent: 'turno!', caption: 'Pequeñas aventuras, grandes sonrisas.' },
    title: 'Momentos de juego',
    src: video4,
    poster: poster4,
    posterWidth: 464,
    posterHeight: 832,
    audioEnabled: false,
  },
  {
    id: 'video-5',
    story: {
      lead: '¡A saltar sin',
      accent: 'parar!',
      caption: 'Los inflables se llenan de energía.',
    },
    title: 'Juegos inflables en acción',
    src: video5,
    poster: poster5,
    posterWidth: 576,
    posterHeight: 1024,
    audioEnabled: false,
  },
  {
    id: 'video-6',
    story: {
      lead: '¡Fiesta al aire',
      accent: 'libre!',
      caption: 'Un día para jugar bajo el cielo abierto.',
    },
    title: 'Inflables al aire libre',
    src: video6,
    poster: poster6,
    posterWidth: 576,
    posterHeight: 1024,
    audioEnabled: false,
  },
];

export const featuredVideos = [videos[5], videos[2], videos[4]];
