import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium, expect } from '@playwright/test';
import { createServer } from 'vite';

let server, browser, baseURL;
before(async () => {
  server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  baseURL = server.resolvedUrls.local[0];
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await server?.close();
});

// Existing layout/media regressions exercise the site after campaign dismissal.
// The dedicated promotion suite covers the first-visit experience separately.
async function regressionPage(options) {
  const page = await browser.newPage({ ...options, serviceWorkers: 'block' });
  await page.route('**/*', (route) =>
    route.request().url().startsWith(baseURL) ? route.continue() : route.abort(),
  );
  await page.addInitScript(() => {
    localStorage.setItem('playpop-promotion-nov-dec-2026-dismissed', 'true');
  });
  return page;
}

const approved = [
  ['castillo-inflable', 'Castillo Inflable', [45000, 50000, 55000, 60000]],
  ['baby-gym', 'Baby Gym', [35000, 40000, 45000, 50000]],
  ['inflable-con-tobogan', 'Inflable con Tobogán', [55000, 60000, 65000, 70000]],
  ['inflable-deportivo-3-en-1', 'Inflable Deportivo 3 en 1', [55000, 60000, 65000, 70000]],
];
const money = (amount) => `₡${new Intl.NumberFormat('es-CR').format(amount)}`;

for (const [width, height] of [
  [320, 568],
  [375, 900],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
]) {
  test(`homepage fits ${width}px while cycling reels, even without global clipping`, async () => {
    const page = await regressionPage({ viewport: { width, height } });
    try {
      await page.goto(baseURL);
      // A root-cause fix must work without the pre-existing main overflow clip.
      await page.addStyleTag({ content: 'html, body, main { overflow: visible !important; }' });
      await expect(page.locator('.video-reels__card')).toHaveCount(3);
      const dimensions = () =>
        page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
        }));
      assert.deepEqual(await dimensions(), { scroll: width, client: width });
      await expect(page.locator('header nav')).toHaveCount(1);
      const popi = page.getByRole('button', { name: 'Saluda a Popi' });
      await expect(popi).toBeInViewport({ ratio: 1 });
      await page
        .locator('.hero__host')
        .evaluate((host) =>
          Promise.all(host.getAnimations({ subtree: true }).map((animation) => animation.finished)),
        );
      const size = await popi.boundingBox();
      const [min, max] =
        width < 768
          ? [100, 140]
          : width < 992
            ? [140, 170]
            : width < 1200
              ? [160, 190]
              : [180, 220];
      assert.ok(size.width >= min && size.width <= max && size.width === size.height);
      await expect(page.locator('.hero__catalog')).toHaveCount(0);
      await expect(page.locator('.hero h1')).toBeInViewport();
      await expect(page.locator('.hero .ticket')).toBeInViewport({ ratio: 1 });
      const video = page.locator('.video-reels video').first();
      const initial = await video.getAttribute('poster');
      await page.getByRole('button', { name: 'Videos siguientes' }).click();
      await expect(video).not.toHaveAttribute('poster', initial);
      await page.getByRole('button', { name: 'Videos anteriores' }).click();
      await expect(video).toHaveAttribute('poster', initial);
      assert.deepEqual(await dimensions(), { scroll: width, client: width });
      const seen = new Set();
      for (let i = 0; i < 4; i++) {
        const href = await page
          .locator('.featured-inflatables .product-card__link')
          .first()
          .getAttribute('href');
        const [slug, , prices] = approved.find(([id]) => href === '/inflables/' + id);
        seen.add(slug);
        const card = page
          .locator('.product-card')
          .filter({ has: page.locator(`a[href="/inflables/${slug}"]`) });
        await expect(card).toContainText(`${money(prices[1])} / 3 horas`);
        const img = card.locator('img');
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);
        assert.equal(await img.evaluate((el) => getComputedStyle(el).objectFit), 'contain');
        assert.equal(
          await card
            .locator('.product-card__media')
            .evaluate((el) => getComputedStyle(el).aspectRatio),
          '4 / 3',
        );
        await page.getByRole('button', { name: 'Inflable siguiente' }).click();
      }
      assert.equal(seen.size, 4);
      assert.deepEqual(await dimensions(), { scroll: width, client: width });
    } finally {
      await page.close();
    }
  });
}

for (const width of [375, 1440]) {
  test(`navbar WhatsApp has visible default, hover and keyboard focus states at ${width}px`, async () => {
    const page = await regressionPage({ viewport: { width, height: 900 } });
    try {
      await page.goto(baseURL);
      const toggle = page.locator('.playpop-navbar .navbar-toggler');
      if (width < 992) await toggle.click();
      const button = page.locator('.playpop-navbar__whatsapp');
      await expect(button).toBeVisible();
      await expect(button).toHaveCSS('background-color', 'rgb(255, 255, 255)');
      await expect(button).toHaveCSS('color', 'rgb(25, 135, 84)');
      await expect(button).toHaveCSS('border-top-color', 'rgb(25, 135, 84)');
      await expect(button).toHaveCSS('border-top-width', '2px');
      await expect(button.locator('i')).toHaveCSS('color', 'rgb(25, 135, 84)');
      assert.ok((await button.boundingBox()).height >= 44);
      assert.ok((await button.getAttribute('href')).startsWith('https://wa.me/50663892727?text='));
      await button.hover();
      await expect(button).toHaveCSS('background-color', 'rgb(25, 135, 84)');
      await expect(button).toHaveCSS('color', 'rgb(255, 255, 255)');
      await expect(button.locator('i')).toHaveCSS('color', 'rgb(255, 255, 255)');
      await page.mouse.move(0, 0);
      await button.focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      await expect(button).toBeFocused();
      await expect(button).toHaveCSS('outline-style', 'solid');
      await expect(button).toHaveCSS('outline-width', '3px');
      await expect(button).toHaveCSS('outline-color', 'rgb(25, 135, 84)');
      if (width < 992) {
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        await page
          .locator('.playpop-navbar__link')
          .filter({ hasText: /^Juegos$/ })
          .click();
        await expect(page).toHaveURL(/\/juegos$/);
        await expect(page.locator('#playpop-navigation')).toBeHidden();
      }
    } finally {
      await page.close();
    }
  });
}

test('catalog and all four detail routes preserve exact pricing and dynamic encoded quotations', async () => {
  const page = await regressionPage({ viewport: { width: 390, height: 900 } });
  try {
    await page.goto(`${baseURL}inflables`);
    for (const [slug, , prices] of approved) {
      const card = page
        .locator('.product-card')
        .filter({ has: page.locator(`a[href="/inflables/${slug}"]`) });
      await expect(card).toContainText(`${money(prices[1])} / 3 horas`);
    }
    for (const [slug, name, prices] of approved) {
      await page.goto(`${baseURL}inflables/${slug}`);
      await expect(page.locator('h1')).toHaveText(name);
      const [, , capacity] = flipProducts.find(([productSlug]) => productSlug === slug);
      await expect(page.locator('main')).toContainText(capacity);
      const buttons = page.locator('.product-detail__duration button');
      await expect(buttons).toHaveCount(4);
      await expect(page.locator('.product-detail__duration [aria-pressed="true"]')).toContainText(
        '3 horas (estándar)',
      );
      for (const hours of [3, 2, 4, 5]) {
        await buttons.filter({ hasText: new RegExp(`^${hours} horas`) }).click();
        const price = money(prices[hours - 2]);
        await expect(page.locator('.product-detail__fact dd').nth(0)).toHaveText(price);
        await expect(page.locator('.product-detail__fact dd').nth(1)).toHaveText(`${hours} horas`);
        const href = await page.locator('.product-detail__whatsapp').getAttribute('href');
        const url = new URL(href);
        const message = url.searchParams.get('text');
        assert.equal(url.origin + url.pathname, 'https://wa.me/50663892727');
        for (const text of [
          `Producto: ${name}`,
          `Duración seleccionada: ${hours} horas`,
          `Precio de referencia: ${price}`,
          'Fecha del evento:',
          'Ubicación del evento:',
          'El transporte se cotiza por separado',
          'no confirma disponibilidad ni reservación',
        ])
          assert.ok(message.includes(text));
        assert.ok(href.endsWith(encodeURIComponent(message)));
        assert.doesNotMatch(message, /cortes[ií]a|juegos? gratis|gratuitos?/i);
      }
      const image = page.locator('.product-detail__image');
      await expect.poll(() => image.evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);
      await expect(image).toHaveCSS('object-fit', 'contain');
      if (slug === 'baby-gym') await expect(image).toHaveAttribute('src', /Baby-gym\.png/);
    }
  } finally {
    await page.close();
  }
});

test('photo collections, video viewer playback and package detail navigation remain functional', async () => {
  const page = await regressionPage();
  try {
    await page.goto(`${baseURL}galeria?filter=photos`);
    await expect(page.locator('.gallery-card')).toHaveCount(4);
    await page.locator('.gallery-card button').first().click();
    const photo = page.locator('.event-viewer__image');
    const firstSrc = await photo.getAttribute('src');
    await page.getByRole('button', { name: 'Fotografía siguiente' }).click();
    await expect(photo).not.toHaveAttribute('src', firstSrc);
    await page.getByRole('button', { name: 'Cerrar momentos' }).click();
    await page.goto(`${baseURL}galeria?filter=videos`);
    await expect(page.locator('.video-gallery-card')).toHaveCount(6);
    await expect(page.locator('.gallery-card')).toHaveCount(0);
    await page.locator('.video-gallery-card').first().click();
    const video = page.locator('.modal video');
    await expect(video).toHaveAttribute('controls', '');
    await expect.poll(() => video.evaluate((el) => !el.paused && el.currentTime > 0)).toBe(true);
    const src = await video.getAttribute('src');
    await page.getByRole('button', { name: 'Video siguiente', exact: true }).click();
    await expect(video).not.toHaveAttribute('src', src);
    await page.getByRole('button', { name: 'Cerrar video' }).click();
    await expect(video).toHaveCount(0);
    await page.goto(`${baseURL}paquetes`);
    await page.locator('a[href="/paquetes/baby-pop"]').click();
    await expect(page.locator('h1')).toHaveText('Baby Pop');
    await expect(page.locator('main')).toContainText(money(40000));
    await expect(page.locator('main')).toContainText('Baby Gym');
  } finally {
    await page.close();
  }
});

const layoutWidths = [320, 375, 390, 430, 768, 1024, 1440];
const close = (actual, expected, label) =>
  assert.ok(Math.abs(actual - expected) <= 1, `${label}: ${actual} versus ${expected}`);

async function measureCards(page, selector, parts = []) {
  return page.locator(selector).evaluateAll(
    (cards, selectors) =>
      cards.map((card) => {
        const { x, y, width, height, bottom } = card.getBoundingClientRect();
        return {
          x,
          y,
          width,
          height,
          bottom,
          parts: selectors.map((selector) => {
            const element = card.querySelector(selector);
            if (!element) return null;
            const rect = element.getBoundingClientRect();
            return {
              x: rect.x,
              y: rect.y,
              width: rect.width,
              height: rect.height,
              bottom: rect.bottom,
            };
          }),
        };
      }),
    parts,
  );
}

function assertRows(cards, label) {
  for (const card of cards) {
    close(card.width, cards[0].width, `${label} widths`);
    for (const peer of cards.filter((item) => Math.abs(item.y - card.y) < 1)) {
      close(peer.height, card.height, `${label} row heights`);
      card.parts.forEach((part, index) => {
        if (part && peer.parts[index])
          close(part.bottom, peer.parts[index].bottom, `${label} aligned part ${index}`);
      });
    }
  }
}

for (const width of layoutWidths) {
  test(`contact symmetry and repeated card groups at ${width}px`, async () => {
    const page = await regressionPage({
      viewport: { width, height: 1000 },
      reducedMotion: 'reduce',
    });
    try {
      await page.goto(`${baseURL}contacto`);
      await page.evaluate(() => document.fonts.ready);
      await page.addStyleTag({ content: 'main { overflow: visible !important; }' });
      const cards = await measureCards(page, '.contact-method-card', [
        '.contact-method-card__icon',
        '.contact-method-card__title',
        '.contact-method-card__action',
      ]);
      assert.equal(cards.length, 4);
      assertRows(cards, 'contact');
      assert.equal(new Set(cards.map((card) => Math.round(card.x))).size, width >= 768 ? 2 : 1);
      assert.equal(new Set(cards.map((card) => Math.round(card.y))).size, width >= 768 ? 2 : 4);
      if (width >= 768) {
        cards.forEach((card) => close(card.height, cards[0].height, 'all contact heights'));
        close(
          cards[1].x - cards[0].x - cards[0].width,
          cards[2].y - cards[0].bottom,
          'contact gaps',
        );
      }
      for (const card of cards) {
        close(card.parts[0].y - card.y, cards[0].parts[0].y - cards[0].y, 'icon inset');
        close(card.parts[1].y - card.y, cards[0].parts[1].y - cards[0].y, 'title inset');
        close(
          card.bottom - card.parts[2].bottom,
          cards[0].bottom - cards[0].parts[2].bottom,
          'action bottom inset',
        );
      }
      const { default: methods } = await server.ssrLoadModule('/src/data/contactMethods.js');
      for (const [index, method] of methods.entries()) {
        await expect(page.locator('.contact-method-card__action').nth(index)).toHaveAttribute(
          'href',
          method.href,
        );
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);

      for (const [route, groups] of [
        ['', [['.featured-packages .package-card', '.package-card__link']]],
        ['inflables', [['.inflatables-grid .product-card', '.product-card__link']]],
        ['juegos', [['.product-card', '.product-card__link']]],
        [
          'paquetes',
          [
            ['.package-card', '.package-card__link'],
            ['.product-card', '.product-card__link'],
          ],
        ],
        ['servicios', [['.product-card', '.product-card__link']]],
        ['galeria?filter=photos', []],
        ['galeria?filter=videos', []],
      ]) {
        await page.goto(`${baseURL}${route}`);
        await page.evaluate(() => document.fonts.ready);
        await page.addStyleTag({ content: 'main { overflow: visible !important; }' });
        if (route.startsWith('galeria')) {
          const photos = route.endsWith('photos');
          const cards = page.locator(photos ? '.gallery-card button' : '.video-gallery-card');
          await expect(cards).toHaveCount(photos ? 4 : 6);
          for (const control of await cards.all()) {
            const { width, height } = await control.boundingBox();
            assert.ok(width >= 44 && height >= 44);
            await expect(control).toHaveAccessibleName(photos ? /^Ver momentos: / : /^Ver video: /);
          }
        }
        for (const [selector, action] of groups) {
          const measured = await measureCards(page, selector, action ? [action] : []);
          assert.ok(measured.length >= 2, `${route} ${selector} has repeated cards`);
          assertRows(measured, `${route} ${selector}`);
        }
        for (const [selector, ratio, fit] of [
          ['.product-card__image', 4 / 3, 'contain'],
          ['.gallery-grid .gallery-card__image', null, 'cover'],
          ['.video-gallery-card__visual img', null, 'contain'],
        ]) {
          for (const media of await page.locator(selector).all()) {
            const box = await media.boundingBox();
            const expected =
              ratio ??
              (await media.evaluate(async (img) => {
                img.loading = 'eager';
                await img.decode();
                return img.naturalWidth / img.naturalHeight;
              }));
            assert.ok(Math.abs(box.width / box.height - expected) < 0.01, `${selector} ratio`);
            if (fit) await expect(media).toHaveCSS('object-fit', fit);
          }
        }
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth),
          width,
          `${route} document width`,
        );
      }
    } finally {
      await page.close();
    }
  });
}

for (const width of layoutWidths) {
  test(`featured product spacing follows content and token rhythm at ${width}px`, async () => {
    const page = await regressionPage({
      viewport: { width, height: 1000 },
      reducedMotion: 'reduce',
    });
    try {
      await page.goto(baseURL);
      const cards = page.locator('.featured-inflatables .product-card');
      await expect(cards).toHaveCount(1);
      const metrics = await cards.evaluateAll((elements) =>
        elements.map((card) => {
          const body = card.querySelector('.product-card__body');
          const title = card.querySelector('.product-card__name');
          const price = card.querySelector('.product-card__description');
          const link = card.querySelector('.product-card__link');
          const bodyRect = body.getBoundingClientRect();
          const titleRect = title.getBoundingClientRect();
          const priceRect = price.getBoundingClientRect();
          const linkRect = link.getBoundingClientRect();
          return {
            paragraphCount: body.querySelectorAll('p').length,
            padding: parseFloat(getComputedStyle(body).paddingLeft),
            titlePriceGap: priceRect.top - titleRect.bottom,
            priceActionGap: linkRect.top - priceRect.bottom,
            priceHeight: priceRect.height,
            priceLineHeight: parseFloat(getComputedStyle(price).lineHeight),
            bottomPadding: bodyRect.bottom - linkRect.bottom,
            actionHeight: linkRect.height,
            priceColor: getComputedStyle(card.querySelector('.product-card__price')).color,
            durationColor: getComputedStyle(card.querySelector('.product-card__duration')).color,
          };
        }),
      );
      for (const metric of metrics) {
        assert.equal(
          metric.paragraphCount,
          1,
          'featured cards show price without long catalog descriptions',
        );
        assert.equal(metric.padding, 16);
        close(metric.titlePriceGap, 4, 'title-to-price gap');
        assert.ok(
          metric.priceActionGap >= 3 && metric.priceActionGap <= 16,
          `compact price-to-action gap: ${metric.priceActionGap}`,
        );
        close(metric.priceHeight, metric.priceLineHeight, 'price occupies one natural line');
        close(metric.bottomPadding, 12, 'action bottom padding');
        assert.ok(metric.actionHeight >= 44, 'touch target');
        assert.notEqual(
          metric.priceColor,
          metric.durationColor,
          'price has stronger contrast than duration',
        );
      }
      if (width === 390 || width === 1440) {
        const { tmpdir } = await import('node:os');
        const { join } = await import('node:path');
        await page
          .locator('.featured-inflatables')
          .screenshot({ path: join(tmpdir(), `playpop-featured-spacing-${width}.png`) });
      }
      // The catalog back and detail page share the short description.
      const { getProductBySlug } = await server.ssrLoadModule('/src/data/products.js');
      const babyGym = getProductBySlug('baby-gym');
      await page.goto(`${baseURL}inflables`);
      await expect(page.locator('.product-card').filter({ hasText: 'Baby Gym' })).toContainText(
        babyGym.shortDescription,
      );
      await page.goto(`${baseURL}inflables/baby-gym`);
      await expect(page.locator('main')).toContainText(babyGym.shortDescription);
      await expect(page.locator('main')).toContainText(babyGym.description);
    } finally {
      await page.close();
    }
  });
}

const flipProducts = [
  ['baby-gym', 'Baby Gym', 'Hasta 8 niños simultáneamente'],
  ['castillo-inflable', 'Castillo Inflable 3×3', 'Hasta 10 niños simultáneamente'],
  ['inflable-con-tobogan', 'Inflable con Tobogán 5×4', 'Hasta 12 niños simultáneamente'],
  ['inflable-deportivo-3-en-1', 'Inflable Deportivo 3 en 1', 'Multiples jugadores.'],
];
const flipCard = (page, name) =>
  page
    .locator('.product-card--flip')
    .filter({ has: page.getByRole('heading', { name, exact: true }) });

for (const width of layoutWidths) {
  test(`inflatable cards keep aligned fronts and stable backs at ${width}px`, async () => {
    const page = await regressionPage({
      viewport: { width, height: 900 },
      hasTouch: true,
      isMobile: width < 768,
      reducedMotion: 'reduce',
    });
    try {
      for (const route of ['', 'inflables']) {
        await page.goto(`${baseURL}${route}`);
        await page.addStyleTag({ content: 'main { overflow: visible !important; }' });
        const selector = '.product-card--flip';
        await expect(page.locator(selector)).toHaveCount(route ? 4 : 1);
        const beforeFlip = await measureCards(page, selector, [
          '.product-card__media',
          '.product-card__name',
          '.product-card__description',
          '.product-card__link',
        ]);
        assertRows(beforeFlip, 'inflatable fronts');
        for (const [slug, name, capacity] of flipProducts) {
          const [, , prices] = approved.find(([approvedSlug]) => approvedSlug === slug);
          if (!route) {
            for (let n = 0; n < 4 && !(await flipCard(page, name).count()); n++)
              await page.getByRole('button', { name: 'Inflable siguiente' }).tap();
          }
          const card = flipCard(page, name);
          const button = card.getByRole('button');
          const heading = card.getByRole('heading', { name, exact: true });
          const link = card.getByRole('link', { name: `Ver detalles de ${name}`, exact: true });
          const front = card.locator('.product-card__face').first();
          const back = card.locator('.product-card__face--back');
          const size = await card.boundingBox();
          await expect(heading).toHaveCount(1);
          await expect(front).toContainText(`${money(prices[1])} / 3 horas`);
          await expect(link).toHaveAttribute('href', `/inflables/${slug}`);
          await expect(back).toHaveAttribute('inert', '');
          await expect(back).toHaveAttribute('aria-hidden', 'true');
          await expect(card.locator('.product-card__rotor')).toHaveCSS('transition-duration', '0s');
          await expect(button).toHaveText('Girar');
          await expect(button).toHaveCSS('clip-path', 'none');
          await button.tap();
          await expect(card).toHaveAttribute('data-flipped', 'true');
          await expect(button).toHaveText('Volver');
          await expect(heading).toHaveCount(1);
          await expect(front).toHaveAttribute('inert', '');
          await expect(front).toHaveAttribute('aria-hidden', 'true');
          const badge = back.locator('.product-card__capacity');
          await expect(badge).toHaveText(capacity);
          const content = await back.locator('.product-card__back-content').boundingBox();
          const title = await heading.boundingBox();
          const summary = await back.locator('.product-card__summary').boundingBox();
          const capacityBox = await badge.boundingBox();
          const action = await link.boundingBox();
          for (const box of [title, summary, capacityBox]) {
            close(box.x + box.width / 2, content.x + content.width / 2, 'centered back element');
            assert.ok(box.width <= content.width + 1, 'content fits horizontally');
          }
          close(
            (title.y + capacityBox.y + capacityBox.height) / 2,
            content.y + content.height / 2,
            'vertically centered content',
          );
          close(summary.y - title.y - title.height, 12, 'description spacing');
          close(capacityBox.y - summary.y - summary.height, 16, 'capacity spacing');
          assert.ok(action.y - capacityBox.y - capacityBox.height >= 12, 'bottom action clearance');
          await expect(link).toHaveAttribute('href', `/inflables/${slug}`);
          const flippedSize = await card.boundingBox();
          close(flippedSize.height, size.height, 'flip height');
          close(flippedSize.width, size.width, 'flip width');
          const frontSize = await front.boundingBox();
          const backSize = await back.boundingBox();
          close(backSize.height, frontSize.height, 'face heights');
          close(backSize.width, frontSize.width, 'face widths');
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
          await button.tap();
          await expect(card).toHaveAttribute('data-flipped', 'false');
        }
      }
      const babyGym = flipCard(page, 'Baby Gym');
      await babyGym.getByRole('button').tap();
      await babyGym.getByRole('link', { name: 'Ver detalles de Baby Gym', exact: true }).tap();
      await expect(page).toHaveURL(/\/inflables\/baby-gym$/);
      await expect(page.locator('main')).toContainText(flipProducts[0][2]);
      await page.goto(`${baseURL}inflables`);
      await babyGym.getByRole('link', { name: 'Ver detalles de Baby Gym', exact: true }).tap();
      await expect(page).toHaveURL(/\/inflables\/baby-gym$/);
    } finally {
      await page.close();
    }
  });
}

test('mouse hover flips and resets, keyboard can flip and reach the active details link', async () => {
  const page = await regressionPage({ viewport: { width: 1440, height: 900 } });
  try {
    await page.goto(`${baseURL}inflables`);
    const card = flipCard(page, 'Baby Gym');
    const button = card.getByRole('button');
    const frontLink = card
      .locator('.product-card__face')
      .first()
      .getByRole('link', { name: 'Ver detalles de Baby Gym', exact: true });
    const backLink = card
      .locator('.product-card__face--back')
      .getByRole('link', { name: 'Ver detalles de Baby Gym', exact: true });
    await expect(card.locator('.product-card__rotor')).toHaveCSS('transition-duration', '0.5s');
    await expect(button).toHaveCSS('clip-path', 'inset(50%)');
    await expect(button).toHaveCSS('pointer-events', 'none');
    await card.locator('img').hover();
    await expect(card).toHaveAttribute('data-flipped', 'true');
    await expect(frontLink).toHaveCount(0);
    await page.mouse.move(0, 0);
    await expect(card).toHaveAttribute('data-flipped', 'false');
    await button.focus();
    await expect(button).toHaveCSS('clip-path', 'none');
    await expect(button).toHaveCSS('outline-style', 'solid');
    await button.press('Enter');
    await expect(card).toHaveAttribute('data-flipped', 'true');
    await expect(button).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(backLink).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(button).toBeFocused();
    await button.press('Space');
    await expect(card).toHaveAttribute('data-flipped', 'false');
    await expect(backLink).toHaveCount(0);
    await page.keyboard.press('Tab');
    await expect(frontLink).toBeFocused();
    await frontLink.press('Enter');
    await expect(page).toHaveURL(/\/inflables\/baby-gym$/);
    await page.goto(`${baseURL}inflables`);
    await frontLink.click();
    await expect(page).toHaveURL(/\/inflables\/baby-gym$/);
  } finally {
    await page.close();
  }
});

for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
  test(`home, snack and package navigation at ${width}px`, async () => {
    const page = await regressionPage({ viewport: { width, height: 900 } });
    try {
      await page.goto(baseURL);
      await expect(page.locator('.hero__image')).toBeVisible();
      for (const slug of ['palomitas-de-maiz', 'algodon-de-azucar']) {
        await page.locator(`.sweets a[href="/snacks/${slug}"]`).click();
        const field = page.getByLabel('Cantidad de unidades');
        await expect(field).toHaveValue('10');
        await field.fill('9');
        await expect(page.locator('a.product-detail__whatsapp')).toHaveCount(0);
        await field.fill('15');
        await expect(page.locator('.product-detail [role=status]')).toContainText(money(15000));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await page.goBack();
      }
      await page.locator('.choices a[href="/paquetes"]').click();
      await page.locator('a[href="/paquetes/playpop-experience"]').click();
      await expect(page).toHaveTitle(/PlayPop Experience/);
      await expect(page.locator('main')).toContainText('10 algodones de azúcar');
      await expect(page.locator('meta[name=description]')).toHaveCount(1);
    } finally {
      await page.close();
    }
  });
}

for (const reducedMotion of ['reduce', 'no-preference']) {
  test(`hero scroll depth and navigation with ${reducedMotion}`, async () => {
    const page = await regressionPage({ viewport: { width: 1440, height: 900 }, reducedMotion });
    try {
      await page.goto(baseURL);
      const image = page.locator('.hero__image');
      await expect(image).toBeVisible();
      const rows = await page
        .locator('header .playpop-navbar__link')
        .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().top));
      assert.equal(new Set(rows).size, 1);
      await page.evaluate(() => window.scrollTo({ top: 390, behavior: 'instant' }));
      await expect(page.locator('header nav')).toHaveAttribute('data-compact', 'true');
      if (reducedMotion === 'reduce') {
        await expect(image).toHaveCSS('transform', 'none');
        await expect(page.locator('.hero h1 span').first()).toHaveCSS('animation-name', 'none');
      } else await expect(image).not.toHaveCSS('transform', 'none');
      await page.setViewportSize({ width: 390, height: 844 });
      const toggle = page.locator('header .navbar-toggler');
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await page.locator('header .playpop-navbar__link').first().focus();
      await page.keyboard.press('Escape');
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await expect(toggle).toBeFocused();
    } finally {
      await page.close();
    }
  });
}

for (const width of [390, 1440]) {
  test(`centered reels, poster selection and progress at ${width}px`, async () => {
    const mobile = width < 768;
    const page = await regressionPage({
      viewport: { width, height: 900 },
      hasTouch: mobile,
      reducedMotion: 'reduce',
    });
    try {
      await page.goto(baseURL);
      const stage = page.locator('.video-reels__stage');
      const player = stage.locator('video');
      const posters = stage.locator('.video-reels__poster:visible');
      await expect(posters).toHaveCount(mobile ? 0 : 2);
      await expect(player).toHaveJSProperty('controls', true);
      await expect(player).toHaveCSS('animation-name', 'none');
      if (!mobile) {
        const poster = posters.last();
        const src = await poster.locator('img').getAttribute('src');
        const before = await poster.boundingBox();
        await poster.click();
        await expect(player).toHaveAttribute('poster', src);
        assert.ok((await player.boundingBox()).width > before.width);
      } else {
        await stage.getByRole('button', { name: 'Videos siguientes' }).tap();
      }
      const dots = page.locator('.video-reels__dot');
      await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true');
      for (let i = 0; i < 6; i++) {
        if (mobile) await dots.nth(i).tap();
        else await dots.nth(i).click();
        await expect(dots.nth(i)).toHaveAttribute('aria-current', 'true');
        await expect(player).toHaveJSProperty('paused', true);
        await stage.locator('.inline-play').click();
        await expect
          .poll(() => player.evaluate((el) => el.muted && !el.paused && el.currentTime > 0))
          .toBe(true);
        const box = await player.boundingBox();
        assert.ok(Math.abs(box.width / box.height - 9 / 16) < 0.01);
        assert.ok(Math.abs(box.x + box.width / 2 - width / 2) < 2);
      }
    } finally {
      await page.close();
    }
  });
}

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [768, 1024],
  [1440, 900],
]) {
  test(`PlayPop inner pages fit at ${width}px and gallery navigation stays synchronized`, async () => {
    const page = await regressionPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    try {
      for (const route of [
        'inflables',
        'juegos',
        'servicios',
        'paquetes',
        'contacto',
        'carrito',
        'ruta-inexistente',
        'inflables/castillo-inflable',
        'juegos/dardos-gigantes',
        'snacks/algodon-de-azucar',
        'paquetes/playpop-experience',
        'galeria',
      ]) {
        await page.goto(baseURL + route);
        await expect(page.locator('main h1')).toHaveCount(1);
        await page.addStyleTag({ content: 'html,body,main{overflow-x:visible!important}' });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, route);
      }
      const track = page.locator('.video-carousel .video-reels__track');
      const last = page.locator('.video-reels__dot').last();
      await last.click();
      await expect(last).toHaveAttribute('aria-current', 'true');
      const featured = track.locator('[data-featured=true] button');
      await expect(featured).toHaveAttribute('aria-label', /Ver video: Inflables al aire libre/);
      const frames = track.locator('.video-reels__frame:visible');
      const showSides =
        width >= 768 &&
        (await track.evaluate((el) => el.closest('.video-carousel').clientWidth)) > 608;
      await expect(frames).toHaveCount(showSides ? 3 : 1);
      const box = await track.boundingBox();
      const center = await featured.boundingBox();
      assert.ok(Math.abs(center.x + center.width / 2 - box.x - box.width / 2) < 2);
      if (showSides) {
        const left = await frames.first().boundingBox();
        const right = await frames.last().boundingBox();
        assert.ok(left.x >= box.x - 1 && right.x + right.width <= box.x + box.width + 1);
        assert.ok(Math.abs(left.height - right.height) < 2 && center.height > left.height);
      }
      await track.focus();
      await page.keyboard.press('ArrowLeft');
      await expect(page.locator('.video-reels__counter')).toHaveText('05 / 06');
      await expect(page.locator('video')).toHaveCount(0);
    } finally {
      await page.close();
    }
  });
}

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [568, 320],
  [768, 1024],
  [1440, 900],
]) {
  test(`cinematic viewer and information grids fit ${width} × ${height}`, async () => {
    const page = await regressionPage({ viewport: { width, height } });
    try {
      await page.goto(baseURL + 'galeria');
      const opener = page.locator('.video-carousel [data-featured=true] button');
      await opener.focus();
      await opener.press('Enter');
      const modal = page.locator('.cinema');
      const media = modal.locator('video');
      await expect(media).toHaveJSProperty('controls', true);
      await expect.poll(() => media.evaluate((el) => !el.paused && el.currentTime > 0)).toBe(true);
      await expect(modal.locator('a')).toHaveCount(0);
      await expect(modal.locator('.video-reels__dot')).toHaveCount(6);
      const next = modal.getByRole('button', { name: 'Video siguiente', exact: true });
      await next.focus();
      await next.press('ArrowRight');
      await expect(modal.locator('.video-reels__counter')).toHaveText('02 / 06');
      await expect(modal.locator('a')).toHaveCount(0);
      await expect(modal.locator('.cinema-mute')).toHaveCount(0);
      await expect(modal.locator('#video-viewer-title')).toHaveText('¡Otra vez al tobogán!');
      await expect(modal.getByRole('button', { name: 'Cerrar video' })).toBeInViewport({
        ratio: 1,
      });
      await expect(next).toBeInViewport({ ratio: 1 });
      await expect(media).toBeInViewport({ ratio: 0.99 });
      const bounds = await media.boundingBox();
      assert.ok(Math.abs(bounds.x + bounds.width / 2 - width / 2) < 2);
      await page.keyboard.press('Escape');
      await expect(modal).toHaveCount(0);
      await expect(opener).toBeFocused();
      for (const route of ['servicios', 'paquetes']) {
        await page.goto(baseURL + route);
        const steps = page.locator('.process-steps > li');
        await expect(steps).toHaveCount(3);
        await steps.first().hover();
        await expect(steps.first()).toHaveCSS('box-shadow', 'none');
        const positions = await steps.evaluateAll((items) =>
          items.map((item) => [
            item.offsetLeft,
            item.offsetHeight,
            item.querySelector('p').offsetTop,
          ]),
        );
        assert.equal(new Set(positions.map((row) => row[0])).size, width >= 768 ? 3 : 1);
        if (width >= 768) {
          assert.equal(new Set(positions.map((row) => row[1])).size, 1);
          assert.equal(new Set(positions.map((row) => row[2])).size, 1);
        }
      }
    } finally {
      await page.close();
    }
  });
}

test('Popi responds to keyboard and touch without motion at 375px', async () => {
  const page = await regressionPage({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  try {
    await page.goto(baseURL);
    const host = page.getByRole('button', { name: 'Saluda a Popi' });
    await expect(host).toBeEnabled();
    await host.focus();
    await expect(host).toHaveCSS('outline-style', 'solid');
    const sprite = host.locator('span');
    await host.press('Enter');
    await expect(sprite).toHaveCSS('background-position', '0% 0%');
    await expect(sprite).toHaveCSS('animation-name', 'none');
    await host.press('Space');
    await expect(sprite).toHaveCSS('background-position', '50% 0%');
    await host.tap();
    await expect(sprite).toHaveCSS('background-position', '100% 0%');
    await expect(sprite).toHaveCSS('background-position', '50% 50%');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  } finally {
    await page.close();
  }
});

for (const width of [390, 1440]) {
  test(`Popi and the inflatable window reverse with native scroll at ${width}px`, async () => {
    const page = await regressionPage({ viewport: { width, height: 844 } });
    try {
      await page.goto(baseURL);
      await expect(
        page.getByRole('heading', { level: 1, name: '¡Que empiece la diversión!' }),
      ).toHaveCount(1);
      const mask = page.locator('.hero__window');
      const salta = page
        .getByRole('link', { name: 'Ver inflables', exact: true })
        .and(page.locator('.hero a'));
      await expect(mask).toHaveCSS('clip-path', /circle\([1-9]/);
      const initial = await mask.evaluate((el) => getComputedStyle(el).clipPath);
      for (const progress of [0.5, 1, 0]) {
        await page.evaluate(
          (n) => window.scrollTo({ top: innerHeight * n, behavior: 'instant' }),
          progress,
        );
        if (progress === 1) {
          await expect(salta).toBeInViewport({ ratio: 1 });
          await expect(salta).toHaveAttribute('href', '#inflables-destacados');
        } else if (progress === 0) {
          await expect(mask).toHaveCSS('clip-path', initial);
          await expect(salta).toBeHidden();
        } else await expect(mask).not.toHaveCSS('clip-path', initial);
        await expect(page.locator('.hero .ticket')).toBeInViewport({ ratio: 1 });
      }
      await page.evaluate(() => window.scrollTo({ top: innerHeight, behavior: 'instant' }));
      await salta.click();
      await expect(page.locator('#inflables-destacados h2')).toBeInViewport();
    } finally {
      await page.close();
    }
  });
}

test('gallery filters preserve focus, history and unrelated parameters without autoplay', async () => {
  const page = await regressionPage({
    viewport: { width: 375, height: 812 },
    reducedMotion: 'reduce',
  });
  try {
    await page.goto(baseURL + 'galeria?ref=fiesta&filter=unknown');
    const filter = (name) => page.getByRole('button', { name, exact: true });
    await expect(filter('Todos')).toHaveAttribute('aria-pressed', 'true');
    for (const [name, query] of [
      ['Fotos', '&filter=photos'],
      ['Videos', '&filter=videos'],
      ['Todos', ''],
    ]) {
      const button = filter(name);
      await button.focus();
      await button.press('Enter');
      await expect(page).toHaveURL(baseURL + 'galeria?ref=fiesta' + query);
      await expect(button).toBeFocused();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('video')).toHaveCount(0);
      await expect(page.locator('.gallery-mosaic')).toHaveCSS('animation-name', 'none');
    }
    await page.goBack();
    await expect(filter('Videos')).toHaveAttribute('aria-pressed', 'true');
    await page.goForward();
    await expect(filter('Todos')).toHaveAttribute('aria-pressed', 'true');
  } finally {
    await page.close();
  }
});

test('navbar tracks one current route after selection, history and return home', async () => {
  const page = await regressionPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  try {
    const current = page.locator('header .active, header [aria-current="page"]');
    const checkRoute = async (href) => {
      await expect(current).toHaveCount(1);
      await expect(current).toHaveAttribute('href', href);
      await expect(current).toHaveAttribute('aria-current', 'page');
    };
    await page.goto(baseURL + 'juegos');
    await checkRoute('/juegos');
    await page.locator('header a[href="/galeria"]').click();
    await checkRoute('/galeria');
    await page.goBack();
    await checkRoute('/juegos');
    await page.locator('.page-intro a[href="/"]').click();
    await checkRoute('/');
  } finally {
    await page.close();
  }
});
