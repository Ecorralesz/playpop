import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import { MemoryRouter, useNavigate } from 'react-router-dom';

let server, createRoot, root, container, navigateTo;
let calls = [],
  pauses = [],
  playImplementation;

before(async () => {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
  // These tests cover existing UI after the welcome promotion has been dismissed.
  dom.window.localStorage.setItem('playpop-promotion-nov-dec-2026-dismissed', 'true');
  for (const name of [
    'window',
    'document',
    'HTMLElement',
    'SVGElement',
    'Element',
    'Node',
    'MutationObserver',
    'Event',
    'MouseEvent',
  ]) {
    globalThis[name] = dom.window[name];
  }
  Object.defineProperty(globalThis, 'navigator', {
    value: dom.window.navigator,
    configurable: true,
  });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.getComputedStyle = dom.window.getComputedStyle;
  window.scrollTo = () => {};
  window.matchMedia = () => ({
    matches: false,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  });
  window.requestAnimationFrame = (callback) => setTimeout(callback, 0);
  window.cancelAnimationFrame = clearTimeout;
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  const media = window.HTMLMediaElement.prototype;
  Object.defineProperty(media, 'paused', {
    configurable: true,
    get() {
      return this.testPaused ?? true;
    },
  });
  Object.defineProperty(media, 'muted', {
    configurable: true,
    get() {
      return this.testMuted ?? false;
    },
    set(value) {
      this.testMuted = value;
      this.dispatchEvent(new Event('volumechange'));
    },
  });
  media.play = function () {
    calls.push({ video: this, src: this.getAttribute('src'), muted: this.muted });
    return playImplementation(this);
  };
  media.pause = function () {
    pauses.push({ video: this, src: this.getAttribute('src') });
    this.testPaused = true;
    this.dispatchEvent(new Event('pause'));
  };
  media.load = function () {};
  ({ createRoot } = await import('react-dom/client'));
  server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    ssr: { external: ['react', 'react-dom', 'react-router-dom', 'react-bootstrap'] },
  });
});

afterEach(async () => {
  if (root) await act(async () => root.unmount());
  root = null;
  container?.remove();
  document.querySelectorAll('.modal-backdrop').forEach((element) => element.remove());
});
after(async () => {
  await server?.close();
  window.close();
});

function finishPlaying(video) {
  video.testPaused = false;
  video.dispatchEvent(new Event('play'));
  return Promise.resolve();
}

async function mount(path, url = '/', props = {}, play = finishPlaying) {
  calls = [];
  pauses = [];
  playImplementation = play;
  const { default: Component } = await server.ssrLoadModule(path);
  function NavigationHarness() {
    navigateTo = useNavigate();
    return null;
  }
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      React.createElement(
        MemoryRouter,
        { initialEntries: [url] },
        React.createElement(
          React.Fragment,
          null,
          React.createElement(Component, props),
          React.createElement(NavigationHarness),
        ),
      ),
    );
  });
}

async function click(element) {
  assert.ok(element, 'Expected a clickable control');
  await act(async () => element.dispatchEvent(new MouseEvent('click', { bubbles: true })));
}
const firstThumbnail = () => document.querySelector('.video-gallery-card');
const viewerVideo = () => document.querySelector('.modal video');
const control = (label) => document.querySelector(`[aria-label="${label}"]`);

// These tests mount the real gallery, Modal, player, router and detail components.
// Only browser media APIs are mocked; JSDOM does not decode MP4 or enforce autoplay policy.
test('thumbnail opens viewer, requests muted playback, reuses player on navigation, and resets on close/reopen', async () => {
  await mount('/src/components/gallery/GalleryGrid/GalleryGrid.jsx', '/galeria?filter=videos');
  assert.equal(calls.length, 0);
  assert.equal(document.querySelectorAll('video').length, 0);
  const thumbnail = firstThumbnail();
  await click(thumbnail);
  const player = viewerVideo();
  assert.ok(player);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].muted, true);
  const firstSrc = player.getAttribute('src');
  player.currentTime = 7;
  await click(control('Video siguiente'));
  assert.equal(viewerVideo(), player, 'Switching should reuse the media element');
  assert.notEqual(player.getAttribute('src'), firstSrc);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].muted, true);
  assert.equal(player.currentTime, 0);
  assert.ok(pauses.some((entry) => entry.video === player));
  await act(async () =>
    control('Video siguiente').dispatchEvent(
      new window.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
    ),
  );
  assert.equal(player.getAttribute('src'), firstSrc);
  player.currentTime = 8;
  await click(control('Cerrar video'));
  assert.equal(player.paused, true);
  assert.equal(player.currentTime, 0);
  assert.equal(viewerVideo(), null);
  await click(thumbnail);
  assert.equal(viewerVideo().getAttribute('src'), firstSrc);
  assert.equal(viewerVideo().currentTime, 0);
  assert.equal(calls.length, 4);
});

async function mountViewer(audioEnabled, play) {
  const { videos } = await server.ssrLoadModule('/src/data/videos.js');
  await mount(
    '/src/components/videos/VideoViewer.jsx',
    '/',
    { video: { ...videos[0], audioEnabled } },
    play,
  );
}
for (const value of [true, undefined, 'true', 1]) {
  test(
    'gallery sound requires strict boolean opt-in (' + typeof value + ' ' + value + ')',
    async () => {
      await mountViewer(value);
      assert.equal(calls[0].muted, value !== true);
      assert.equal(viewerVideo().paused, false);
    },
  );
}
test('audio rejection falls back to muted playback with native audio controls', async () => {
  const attempt = (video) =>
    video.muted
      ? finishPlaying(video)
      : Promise.reject(new DOMException('Audio blocked', 'NotAllowedError'));
  await mountViewer(true, attempt);
  const player = viewerVideo();
  assert.deepEqual(
    calls.map((call) => call.muted),
    [false, true],
  );
  assert.equal(player.muted, true);
  assert.equal(player.controls, true);
  assert.equal(player.hasAttribute('controlslist'), false);
  assert.doesNotMatch(
    document.querySelector('.modal').textContent,
    /Activar sonido|Silenciar|Abrir video directamente/,
  );
  assert.equal(document.querySelector('#video-viewer-title a'), null);
  assert.equal(document.querySelector('.playpop-video-player button'), null);
});

test('both playback failures expose an accessible Play control and a user retry succeeds', async () => {
  const attempt = () => Promise.reject(new DOMException('Blocked', 'NotAllowedError'));
  await mountViewer(true, attempt);
  assert.equal(calls.length, 2);
  const retry = document.querySelector('.playpop-video-player__retry button');
  assert.match(retry.getAttribute('aria-label'), /Reproducir video:/);
  assert.match(
    document.querySelector('.playpop-video-player__retry').textContent,
    /El navegador no pudo/,
  );
  playImplementation = finishPlaying;
  await click(retry);
  assert.equal(viewerVideo().paused, false);
  assert.equal(document.querySelector('.playpop-video-player__retry'), null);
});

test('late rejection from a previous video cannot mute or restart the newly selected clip', async () => {
  await mount('/src/components/gallery/GalleryGrid/GalleryGrid.jsx', '/galeria?filter=videos');
  let rejectOld;
  playImplementation = () =>
    new Promise((_, reject) => {
      rejectOld = reject;
    });
  await click(firstThumbnail());
  playImplementation = finishPlaying;
  await click(control('Video siguiente'));
  const currentSrc = viewerVideo().getAttribute('src');
  await act(async () => rejectOld(new DOMException('Late blocked audio', 'NotAllowedError')));
  assert.equal(calls.length, 2);
  assert.equal(viewerVideo().getAttribute('src'), currentSrc);
  assert.equal(viewerVideo().muted, true);
  assert.equal(document.querySelector('.playpop-video-player__retry'), null);
});

test('closing with playback pending cancels fallback and no initial homepage autoplay occurs', async () => {
  await mount('/src/components/home/VideoReels/VideoReels.jsx');
  assert.equal(calls.length, 0);
  assert.equal(document.querySelectorAll('video').length, 1);
  assert.ok(
    [...document.querySelectorAll('video')].every(
      (video) => video.preload === 'none' && !video.autoplay,
    ),
  );
  await act(async () => root.unmount());
  root = null;
  container.remove();
  await mount('/src/components/gallery/GalleryGrid/GalleryGrid.jsx', '/galeria?filter=videos');
  let rejectPending;
  playImplementation = () =>
    new Promise((_, reject) => {
      rejectPending = reject;
    });
  await click(firstThumbnail());
  const player = viewerVideo();
  player.currentTime = 5;
  await click(control('Cerrar video'));
  await act(async () => rejectPending(new DOMException('Late failure', 'NotAllowedError')));
  assert.equal(calls.length, 1);
  assert.equal(player.currentTime, 0);
  assert.equal(player.paused, true);
  assert.equal(viewerVideo(), null);
});

test('real duration buttons update summary and encoded quotation for all inflatables; product navigation resets state', async () => {
  await mount('/src/App.jsx', '/inflables/baby-gym');
  const { getProductsByCategory, getProductRoute } =
    await server.ssrLoadModule('/src/data/products.js');
  const { getInflatablePrice, formatColones } = await server.ssrLoadModule('/src/data/pricing.js');
  for (const product of getProductsByCategory('inflatable')) {
    await act(async () => navigateTo(getProductRoute(product)));
    const selected = () =>
      document.querySelector('.product-detail__duration button[aria-pressed="true"]');
    assert.match(selected().textContent, /^3 horas \(estándar\)/);
    assert.equal(document.querySelectorAll('.product-detail__duration button').length, 4);
    for (const hours of [3, 2, 4, 5]) {
      const button = [...document.querySelectorAll('.product-detail__duration button')].find(
        (item) => item.textContent.startsWith(`${hours} horas`),
      );
      await click(button);
      assert.equal(selected(), button);
      const facts = [...document.querySelectorAll('.product-detail__fact dd')].map(
        (item) => item.textContent,
      );
      const amount = formatColones(getInflatablePrice(product.id, hours));
      assert.equal(facts[0], amount);
      assert.equal(facts[1], `${hours} horas`);
      const href = document.querySelector('.product-detail__whatsapp').getAttribute('href');
      const message = new URL(href).searchParams.get('text');
      assert.ok(message.includes(`Producto: ${product.name}`));
      assert.ok(message.includes(`Duración seleccionada: ${hours} horas`));
      assert.ok(message.includes(`Precio de referencia: ${amount}`));
      assert.match(message, /Fecha del evento:|Ubicación del evento:/);
      assert.match(message, /transporte se cotiza por separado/);
      assert.match(message, /no confirma disponibilidad ni reservación/);
      assert.ok(href.includes(encodeURIComponent(message)));
      assert.equal(new URL(href).origin + new URL(href).pathname, 'https://wa.me/50663892727');
      assert.doesNotMatch(message, /cortes[ií]a|juegos? gratis|gratuitos?/i);
    }
    assert.equal(document.querySelector('.product-detail table'), null);
  }
  await act(async () => navigateTo('/juegos/mini-golf'));
  assert.equal(document.querySelector('.product-detail__duration'), null);
  assert.match(document.querySelector('.product-detail__facts').textContent, /15[.,\s]000/);
  await act(async () => navigateTo('/inflables/baby-gym'));
  assert.match(
    document.querySelector('.product-detail__duration button[aria-pressed="true"]').textContent,
    /^3 horas/,
  );
});

test('Contact page and footer expose approved links without duplicate contact methods', async () => {
  await mount('/src/App.jsx', '/contacto');
  const { socialLinks } = await server.ssrLoadModule('/src/config/social.js');
  const { EMAIL_URL, CONTACT_EMAIL, WHATSAPP_URL } =
    await server.ssrLoadModule('/src/config/contact.js');
  const cards = document.querySelectorAll('.contact-method-card');
  assert.equal(cards.length, 4);
  const contactSection = document.querySelector('.contact-methods');
  const footer = document.querySelector('footer');
  for (const section of [contactSection, footer]) {
    const emails = [...section.querySelectorAll('a')].filter(
      (link) => link.getAttribute('href') === EMAIL_URL,
    );
    assert.equal(emails.length, 1);
    assert.ok(section.textContent.includes(CONTACT_EMAIL));
    for (const social of socialLinks) {
      const links = [...section.querySelectorAll('a')].filter(
        (link) => link.getAttribute('href') === social.href,
      );
      assert.equal(links.length, 1);
      assert.equal(links[0].target, '_blank');
      assert.equal(links[0].rel, 'noopener noreferrer');
      assert.equal(links[0].getAttribute('aria-label'), social.ariaLabel);
      assert.ok(links[0].textContent.includes(section === footer ? social.name : 'Visitar perfil'));
    }
    assert.ok(
      [...section.querySelectorAll('a')].some((link) => link.href.startsWith(WHATSAPP_URL)),
    );
    assert.doesNotMatch(section.textContent, /Pendiente/);
  }
});

test('selecting either side poster pauses playback and starts the chosen clip muted', async () => {
  await mount('/src/components/home/VideoReels/VideoReels.jsx');
  await click(document.querySelector('.inline-play'));
  for (const side of [1, 0]) {
    const first = document.querySelector('video');

    assert.equal(first.paused, false);
    const preview = document.querySelectorAll('.video-reels__poster')[side];
    const poster = preview.querySelector('img').src;
    await click(preview);
    assert.equal(first.paused, true);
    const active = document.querySelector('video');
    assert.equal(active.poster, poster);
    assert.equal(active.paused, false);
    assert.equal(active.muted, true);
    assert.ok(document.activeElement === active);
    assert.equal(document.querySelectorAll('video').length, 1);
  }
  assert.equal(calls.length, 3);
});

test('shared product cards contain promotional artwork and gallery posters reserve their individual dimensions', async () => {
  const { readFile } = await import('node:fs/promises');
  const stylesheet = document.createElement('style');
  for (const path of [
    '../src/components/common/ProductCard/ProductCard.css',
    '../src/components/catalog/ProductDetail/ProductDetail.css',
    '../src/components/common/GalleryCard/GalleryCard.css',
    '../src/components/videos/Videos.css',
    '../src/components/gallery/GalleryGrid/GalleryGrid.css',
    '../src/components/home/VideoReels/VideoReels.css',
  ])
    stylesheet.textContent += await readFile(new URL(path, import.meta.url), 'utf8');
  document.head.append(stylesheet);
  try {
    await mount('/src/App.jsx', '/inflables');
    const images = document.querySelectorAll('.product-card__image');
    assert.equal(images.length, 4);
    for (const image of images) {
      assert.equal(getComputedStyle(image).objectFit, 'contain');
      assert.equal(getComputedStyle(image).objectPosition, 'center');
    }
    for (const card of document.querySelectorAll('.product-card')) {
      assert.equal(
        getComputedStyle(card.querySelector('.product-card__media')).aspectRatio,
        '4 / 3',
      );
      assert.equal(
        getComputedStyle(card.querySelector('.product-card__description')).marginTop,
        'auto',
      );
    }
    await act(async () => navigateTo('/juegos'));
    assert.equal(document.querySelectorAll('.product-card__image').length, 7);
    for (const image of document.querySelectorAll('.product-card__image'))
      assert.equal(getComputedStyle(image).objectFit, 'contain');
    await act(async () => navigateTo('/inflables/inflable-con-tobogan'));
    assert.equal(
      getComputedStyle(document.querySelector('.product-detail__image')).objectFit,
      'contain',
    );
    await act(async () => navigateTo('/galeria'));
    assert.equal(
      getComputedStyle(document.querySelector('.gallery-card__image')).objectFit,
      'cover',
    );
    assert.equal(
      getComputedStyle(document.querySelector('.video-reels__frame')).aspectRatio,
      'auto',
    );
    await act(async () => navigateTo('/galeria?filter=videos'));
    const posters = [...document.querySelectorAll('.video-gallery-card')];
    assert.equal(posters.length, 6);
    assert.deepEqual(
      posters.map((button) => {
        const img = button.querySelector('img');
        assert.equal(button.getAttribute('aria-label'), 'Ver video: ' + button.textContent.trim());
        assert.equal(button.querySelectorAll('.bi-play-fill').length, 1);
        assert.equal(getComputedStyle(img).objectFit, 'contain');
        return [img.width, img.height];
      }),
      [
        [576, 768],
        [576, 1024],
        [576, 1024],
        [464, 832],
        [576, 1024],
        [576, 1024],
      ],
    );
  } finally {
    stylesheet.remove();
  }
});

test('quotation templates preserve encoding and payment conditions', async () => {
  const { getQuotationUrl } = await import('../src/config/contact.js');
  for (const options of [
    {},
    { name: 'Cañón & diversión', hours: 3, price: 5000 },
    { name: 'Doble Diversión', isPackage: true },
    { name: 'Algodón', quantity: 11 },
  ]) {
    const url = new URL(getQuotationUrl(options));
    const message = url.searchParams.get('text');
    assert.equal(url.search, '?text=' + encodeURIComponent(message));
    for (const part of [
      options.name ?? 'evento',
      'Fecha del evento',
      'Hora aproximada',
      'Ubicación',
      'adelanto del 50%',
      'no confirma disponibilidad',
    ])
      assert.ok(message.includes(part));
    assert.equal(message.includes('instalación'), !options.quantity);
    if (options.isPackage)
      assert.match(message, /Paquete: Doble Diversión.*\nPrecio de referencia: Consultar/);
    if (options.quantity) assert.match(message, /Cantidad: 11 unidades\nSubtotal: ₡11\D000/);
  }
});

test('snack totals, invalid input, increments and navigation reset for both snacks', async () => {
  const { getProductsByCategory, getProductRoute } =
    await server.ssrLoadModule('/src/data/products.js');
  const snacks = getProductsByCategory('snack');
  assert.equal(snacks.length, 2);
  await mount('/src/App.jsx', '/servicios');
  for (const item of snacks) {
    await act(async () => navigateTo(getProductRoute(item)));
    const input = document.querySelector('.product-detail input');
    const link = () => document.querySelector('a.product-detail__whatsapp');
    assert.equal(input.value, '10');
    assert.ok(control('Restar una unidad').disabled);
    await click(control('Sumar una unidad'));
    assert.equal(input.value, '11');
    await click(control('Restar una unidad'));
    assert.equal(input.value, '10');
    for (const value of [
      '10',
      '11',
      '15',
      '20',
      '30',
      '',
      '9',
      '-10',
      '10.1',
      'abc',
      '1e2',
      '9007199254741',
      '31',
    ]) {
      await act(async () => {
        Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(
          input,
          value,
        );
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      if (!['10', '11', '15', '20', '30', '31'].includes(value)) {
        assert.equal(link(), null);
        assert.equal(input.getAttribute('aria-invalid'), 'true');
        continue;
      }
      const total = document.querySelector('.product-detail [role=status]').textContent;
      assert.equal(total.replace(/\D/g, ''), value + '000');
      const draft = new URL(link().href).searchParams.get('text');
      assert.ok(draft.includes(total) && draft.includes(item.name));
      assert.doesNotMatch(draft, /instalación/);
    }
  }
});

test('package cards and details match all six quotes and restrictions', async () => {
  await mount('/src/App.jsx', '/paquetes');
  const { packages } = await server.ssrLoadModule('/src/data/packages.js');
  const cards = [...document.querySelectorAll('.package-card')];
  assert.equal(cards.length, 6);
  for (const item of packages) {
    const card = cards.find((c) => c.querySelector('h3').textContent === item.name);
    await act(async () => navigateTo(card.querySelector('a').getAttribute('href')));
    const detail = document.querySelector('.package-detail');
    const draft = new URL(detail.querySelector('a.package-detail__whatsapp').href).searchParams.get(
      'text',
    );
    for (const content of [card.textContent, detail.textContent, draft]) {
      assert.ok(content.includes(item.name));
      assert.ok(
        content.includes(
          item.price ? '₡' + new Intl.NumberFormat('es-CR').format(item.price) : 'Consultar',
        ),
      );
      if (item.snacks?.length) assert.match(content, /10 algodones de azúcar/);
    }
    for (const content of [card.textContent, detail.textContent]) {
      if (item.requiresGameApproval) assert.match(content, /aprobación/);
      if (item.courtesyGameCount) assert.match(content, /según la disponibilidad/);
    }
  }
});

test('home discovery, inflatable flip controls and approved photo navigation', async () => {
  await mount('/src/App.jsx', '/');
  assert.equal(document.querySelector('.hero h1').textContent, '¡Que empiece la diversión!');
  assert.ok(document.querySelector('.hero button[aria-label="Saluda a Popi"]'));
  assert.equal(
    document.querySelector('.hero .ticket').href,
    (await server.ssrLoadModule('/src/config/contact.js')).GENERAL_QUOTATION_URL,
  );
  assert.deepEqual(
    [...document.querySelectorAll('.choices a,.sweets a')].map((a) => a.getAttribute('href')),
    [
      '/inflables',
      '/juegos',
      '/paquetes',
      '#snacks',
      '/snacks/palomitas-de-maiz',
      '/snacks/algodon-de-azucar',
    ],
  );
  await act(async () => navigateTo('/inflables'));
  const cards = document.querySelectorAll('.product-card--flip');
  assert.equal(cards.length, 4);
  for (const card of cards) {
    for (const state of ['true', 'false']) {
      await click(card.querySelector('button'));
      assert.equal(card.dataset.flipped, state);
    }
  }
  await act(async () => navigateTo('/galeria?filter=photos'));
  await click(document.querySelector('.gallery-card button'));
  const photo = () => document.querySelector('.event-viewer__image').src;
  const first = photo();
  await click(control('Fotografía siguiente'));
  assert.notEqual(photo(), first);
  await click(control('Cerrar momentos'));
});

test('route metadata follows catalog, game prices, packages, missing pages and home', async () => {
  const { products, getProductRoute } = await server.ssrLoadModule('/src/data/products.js');
  const { packages, getPackageRoute } = await server.ssrLoadModule('/src/data/packages.js');
  await mount('/src/App.jsx', '/');
  for (const [path, name] of [
    ['/inflables', 'inflables'],
    ['/juegos', 'juegos'],
    ['/paquetes', 'Paquetes'],
    ['/servicios', 'Servicios'],
    ['/galeria', 'Fotos'],
    ['/contacto', 'Contacto'],
    ['/carrito', 'Carrito'],
    ...products.map((p) => [getProductRoute(p), p.name]),
    ...packages.map((p) => [getPackageRoute(p), p.name]),
    ['/snacks', 'Página no encontrada'],
    ['/paquetes/otro', 'Página no encontrada'],
    ['/juegos/otro', 'Página no encontrada'],
    ['/', 'Alquiler de inflables y juegos en Costa Rica | PlayPop'],
  ]) {
    await act(async () => navigateTo(path));
    assert.ok(document.title.includes(name), path);
    const tags = document.querySelectorAll('meta[name="description"]');
    assert.equal(tags.length, 1);
    assert.equal(
      tags[0].content,
      document.querySelector('meta[property="og:description"]').content,
    );
    assert.ok(document.querySelector('meta[property="og:image"]').content);
    const game = products.find((p) => p.category === 'game' && getProductRoute(p) === path);
    if (game)
      assert.equal(
        document.querySelector('.product-detail__fact dd').textContent.replace(/\D/g, ''),
        String(game.price),
      );
  }
});

test('configured welcome promotion is suppressed after expiration in Costa Rica', async () => {
  const { welcomePromotion } = await server.ssrLoadModule('/src/config/promotions.js');
  const { isPromotionActive } = await import('../src/utils/promotions.js');
  assert.equal(isPromotionActive(welcomePromotion, new Date('2026-12-27T12:00:00Z')), false);
});

test('one header, keyboard discovery and all four spotlight quotations', async () => {
  await mount('/src/App.jsx', '/');
  assert.equal(document.querySelectorAll('header nav').length, 1);
  assert.ok(document.querySelector('header a[href="/servicios"]'));
  assert.equal(document.querySelector('.hero__catalog'), null);
  for (const link of document.querySelectorAll('.choices a')) {
    await act(async () => link.focus());
    assert.equal(link.dataset.active, 'true');
  }
  const { getProductsByCategory } = await server.ssrLoadModule('/src/data/products.js');
  const { getQuotationUrl } = await server.ssrLoadModule('/src/config/contact.js');
  const section = document.querySelector('.featured-inflatables');
  const products = getProductsByCategory('inflatable');
  assert.equal(products.length, 4);
  for (const product of products) {
    assert.equal(
      section.querySelector('.ticket').href,
      getQuotationUrl({ name: product.name, hours: product.rentalHours, price: product.price }),
    );
    assert.equal(
      section.querySelector('.product-card__link').pathname,
      '/inflables/' + product.slug,
    );
    await click(section.querySelector('.product-card__flip-control'));
    assert.equal(section.querySelector('article').dataset.flipped, 'true');
    await click(section.querySelector('[aria-label="Inflable siguiente"]'));
    assert.equal(section.querySelector('article').dataset.flipped, 'false');
  }
  assert.equal(document.querySelectorAll('.featured-packages .package-card').length, 6);
});

test('six featured posters cycle in both directions without starting playback', async () => {
  await mount('/src/components/home/VideoReels/VideoReels.jsx');
  const posters = new Set();
  for (let i = 0; i < 6; i++) {
    posters.add(document.querySelector('video').poster);
    await click(document.querySelector('[aria-label="Videos siguientes"]'));
  }
  assert.equal(posters.size, 6);
  assert.equal(document.querySelector('video').poster, [...posters][0]);
  await click(document.querySelector('[aria-label="Videos anteriores"]'));
  assert.equal(document.querySelector('video').poster, [...posters][5]);
  assert.equal(calls.length, 0);
});

test('all six carousel choices synchronize titles, keyboard focus, posters and native controls', async () => {
  await mount('/src/components/home/VideoReels/VideoReels.jsx');
  const { videos } = await server.ssrLoadModule('/src/data/videos.js');
  const dots = [...document.querySelectorAll('.video-reels__dot')];
  assert.equal(dots.length, 6);
  const selected = new Set();
  for (const dot of dots) {
    await click(dot);
    assert.equal(dot.getAttribute('aria-current'), 'true');
    assert.equal(document.querySelectorAll('.video-reels__dot[aria-current]').length, 1);
    const cards = document.querySelectorAll('.video-reels__card');
    assert.equal(cards.length, 3);
    const player = cards[1].querySelector('video');
    assert.ok(player.controls && player.playsInline && !player.autoplay);
    assert.equal(player.preload, 'none');
    assert.equal(player.hasAttribute('controlslist'), false);
    assert.equal(player.hasAttribute('disableRemotePlayback'), false);
    assert.ok(dot.getAttribute('aria-label').endsWith(player.getAttribute('aria-label')));
    selected.add(player.src);
    for (const card of cards) {
      const link = card.querySelector('h3');
      const item = videos.find((v) => v.title === link.textContent.trim());
      assert.equal(card.querySelector('a'), null);
      if (card === cards[1]) {
        assert.equal(player.getAttribute('src'), item.src);
        assert.equal(player.getAttribute('poster'), item.poster);
      } else assert.equal(card.querySelector('button img').getAttribute('src'), item.poster);
    }
  }
  assert.equal(selected.size, 6);
  const key = async (el, name) =>
    act(async () =>
      el.dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true })),
    );
  dots[5].focus();
  await key(dots[5], 'ArrowRight');
  assert.ok(document.activeElement === dots[0]);
  assert.equal(dots[0].getAttribute('aria-current'), 'true');
  await key(document.querySelector('video'), 'ArrowRight');
  assert.equal(dots[0].getAttribute('aria-current'), 'true');
  await key(dots[0], 'ArrowLeft');
  assert.equal(dots[5].getAttribute('aria-current'), 'true');
  assert.equal(calls.length, 0);
});

test('catalog quotes match detail drafts for every inflatable, game and package', async () => {
  await mount('/src/App.jsx', '/inflables');
  for (const [route, selector, count] of [
    ['/inflables', '.product-card', 4],
    ['/juegos', '.product-card', 7],
    ['/paquetes', '.package-card', 6],
  ]) {
    await act(async () => navigateTo(route));
    const cards = [...document.querySelectorAll(selector)];
    assert.equal(cards.length, count);
    for (const card of cards) {
      const path = card.querySelector('a[href^="/"]').getAttribute('href');
      const links = [...card.querySelectorAll('.catalog-quote')];
      assert.equal(links.length, route === '/inflables' ? 2 : 1);
      await act(async () => navigateTo(path));
      const detail = document.querySelector('.product-detail__whatsapp,.package-detail__whatsapp');
      for (const link of links) assert.equal(link.href, detail.href, path);
      assert.equal(document.querySelector('.detail-return').pathname, route);
    }
  }
});

test('homepage and gallery reuse approved branding and segmented controls without duplicate players', async () => {
  await mount('/src/App.jsx', '/');
  for (const route of ['/', '/galeria']) {
    await act(async () => navigateTo(route));
    const cards = [...document.querySelectorAll('.album .gallery-card')];
    assert.deepEqual(
      cards.map((card) => card.querySelectorAll('.gallery-card__badge img').length),
      [0, 1, 0, 1],
    );
    assert.equal(document.querySelectorAll('.video-reels__dot').length, 6);
    assert.equal(document.querySelectorAll('.video-reels__arrow').length, 2);
    assert.equal(document.querySelectorAll('video').length, route === '/' ? 1 : 0);
    assert.equal(document.querySelectorAll('.inner-page').length, route === '/' ? 0 : 1);
  }
  const track = document.querySelector('.video-reels__track');
  const segments = document.querySelectorAll('.video-reels__dot');
  const { videos } = await server.ssrLoadModule('/src/data/videos.js');
  for (let i = 0; i < 6; i++) {
    await click(segments[i]);
    assert.equal(segments[i].getAttribute('aria-current'), 'true');
    assert.equal(track.children.length, 3);
    assert.equal(track.children[1].dataset.featured, 'true');
    assert.equal(track.children[1].querySelector('img').getAttribute('src'), videos[i].poster);
  }
  await click(track.children[2].querySelector('button'));
  assert.equal(segments[0].getAttribute('aria-current'), 'true');
  assert.equal(calls.length, 1);
  const media = viewerVideo();
  assert.equal(media.getAttribute('src'), videos[0].src);
  await act(async () => navigateTo('/contacto'));
  assert.equal(media.paused, true);
});

test('all inner introductions keep one title, one primary navigation and the configured contact', async () => {
  await mount('/src/App.jsx', '/contacto');
  const { GENERAL_QUOTATION_URL } = await server.ssrLoadModule('/src/config/contact.js');
  for (const route of [
    '/contacto',
    '/servicios',
    '/juegos',
    '/inflables',
    '/paquetes',
    '/galeria',
    '/carrito',
    '/ruta-inexistente',
  ]) {
    await act(async () => navigateTo(route));
    assert.equal(document.querySelectorAll('header nav').length, 1, route);
    assert.equal(document.querySelectorAll('main h1').length, 1, route);
    assert.equal(
      document.querySelector('.page-intro .pop-action').href,
      GENERAL_QUOTATION_URL,
      route,
    );
  }
});

test('gallery featured poster opens a single native player with six synchronized modal choices', async () => {
  await mount('/src/App.jsx', '/galeria');
  const { videos } = await server.ssrLoadModule('/src/data/videos.js');
  await click(document.querySelector('.video-reels__card[data-featured=true] button'));
  const modal = document.querySelector('.cinema');
  const segments = modal.querySelectorAll('.video-reels__dot');
  assert.equal(segments.length, 6);
  for (let i = 0; i < 6; i++) {
    await click(segments[i]);
    assert.equal(document.querySelectorAll('video').length, 1);
    assert.equal(segments[i].getAttribute('aria-current'), 'true');
    assert.equal(modal.querySelector('a'), null);
    const { lead, accent, caption } = videos[i].story;
    assert.equal(modal.querySelector('.cinema__eyebrow').textContent, 'MOMENTOS PLAYPOP');
    assert.equal(modal.querySelector('#video-viewer-title').textContent, lead + ' ' + accent);
    assert.equal(modal.querySelector('.cinema__caption').textContent, caption);
    assert.equal(viewerVideo().getAttribute('aria-label'), videos[i].title);
    assert.equal(modal.querySelector('.playpop-video-player button'), null);
    assert.equal(typeof videos[i].audioEnabled, 'boolean');
    assert.equal(viewerVideo().muted, !videos[i].audioEnabled);
    assert.equal(viewerVideo().paused, false);
    assert.equal(viewerVideo().getAttribute('src'), videos[i].src);
    assert.equal(viewerVideo().controls, true);
  }
  const player = viewerVideo();
  await click(control('Cerrar video'));
  assert.equal(player.paused, true);
  assert.equal(viewerVideo(), null);
});

test('services and package instructions share a noninteractive three-step list', async () => {
  await mount('/src/App.jsx', '/servicios');
  for (const route of ['/servicios', '/paquetes']) {
    await act(async () => navigateTo(route));
    const steps = document.querySelectorAll('ol.process-steps > li');
    assert.equal(steps.length, 3);
    steps.forEach((step, i) => {
      assert.equal(step.querySelector('span').textContent, String(i + 1));
      assert.ok(step.querySelector('h3').textContent.trim());
      assert.ok(step.querySelector('p').textContent.trim());
      assert.equal(step.querySelector('button, a, [tabindex]'), null);
    });
  }
});

test('all six homepage plays stay muted even with gallery audio enabled and recover after rejection', async () => {
  const { videos } = await server.ssrLoadModule('/src/data/videos.js');
  await mount('/src/components/videos/VideoCarousel.jsx', '/', {
    videos: videos.map((video) => ({ ...video, audioEnabled: true })),
  });
  const start = () => document.querySelector('.inline-play');
  playImplementation = () => Promise.reject(new DOMException('Blocked', 'NotAllowedError'));
  await click(start());
  assert.ok(document.querySelector('.playback-notice'));
  playImplementation = finishPlaying;
  for (const dot of document.querySelectorAll('.video-reels__dot')) {
    await click(dot);
    const player = document.querySelector('video');
    assert.equal(player.paused, true);
    await click(start());
    assert.equal(player.muted, true);
    assert.equal(player.paused, false);
    assert.equal(start(), null);
    await act(async () => player.pause());
    assert.ok(start());
  }
  assert.equal(calls.length, 7);
});

test('Popi tracks sectors, cycles reactions, restores direction and releases work', async (t) => {
  let sheet,
    pending,
    visibility,
    disconnected = false;
  const media = new window.EventTarget();
  t.mock.method(window, 'matchMedia', () => media);
  t.mock.method(window, 'Image', function () {
    sheet = {};
    return sheet;
  });
  t.mock.method(window, 'requestAnimationFrame', (callback) => {
    pending = callback;
    return 1;
  });
  t.mock.method(window, 'cancelAnimationFrame', () => {
    pending = null;
  });
  window.IntersectionObserver = globalThis.IntersectionObserver = class {
    constructor(callback) {
      visibility = callback;
    }
    observe() {}
    disconnect() {
      disconnected = true;
    }
  };
  t.after(() => {
    delete window.IntersectionObserver;
    delete globalThis.IntersectionObserver;
  });
  await mount('/src/components/common/InteractivePopi/InteractivePopi.jsx');
  const button = container.querySelector('button[aria-label="Saluda a Popi"]');
  button.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
  visibility([{ isIntersecting: true }]);
  await act(() => sheet.onload());
  const sprite = () => button.firstElementChild;
  const position = (i) =>
    assert.equal(sprite().style.backgroundPosition, `${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%`);
  const move = (x, y) =>
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: y }));
  function flush() {
    const cb = pending;
    pending = null;
    act(() => cb());
  }
  position(4);
  for (let i = 0; i < 9; i++) {
    move((i % 3) * 50, Math.floor(i / 3) * 50);
    flush();
    position(i);
    assert.equal(sprite().style.transform, i % 3 === 0 ? 'scaleX(-1)' : '');
  }
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (let i = 0; i < 10; i++) {
    act(() => button.click());
    assert.match(sprite().style.backgroundImage, /popper-reactions/);
    act(() => t.mock.timers.tick(1099));
    position(i % 9);
  }
  move(51, 0);
  flush();
  position(0);
  act(() => t.mock.timers.tick(1));
  position(1);
  assert.match(sprite().style.backgroundImage, /popper-directional/);
  media.matches = true;
  act(() => {
    media.dispatchEvent(new Event('change'));
  });
  position(4);
  move(100, 50);
  assert.equal(pending, null);
  act(() => button.click());
  position(1);
  media.matches = false;
  media.dispatchEvent(new Event('change'));
  move(0, 0);
  visibility([{ isIntersecting: false }]);
  assert.equal(pending, null);
  visibility([{ isIntersecting: true }]);
  move(0, 0);
  const clear = t.mock.method(globalThis, 'clearTimeout');
  act(() => root.unmount());
  root = null;
  assert.ok(clear.mock.callCount());
  assert.ok(disconnected);
  move(0, 0);
  assert.equal(pending, null);
  assert.equal(sheet.onload, null);
});
