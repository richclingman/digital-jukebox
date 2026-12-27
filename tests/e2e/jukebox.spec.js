import { expect, test } from '@playwright/test';

function siteOrigin() {
  const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:4173';
  return new URL(baseUrl).origin;
}

function jukeboxUrl() {
  const baseUrl = process.env.BASE_URL;
  if (!baseUrl) {
    return '/';
  }
  const url = new URL(baseUrl);
  if (url.pathname === '/jukebox' || url.pathname === '/jukebox/') {
    url.pathname = '/';
  }
  return url.toString();
}

async function openJukebox(page) {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      pageErrors.push(message.text());
    }
  });
  page._jukeboxPageErrors = pageErrors;

  const response = await page.goto(jukeboxUrl());
  expect(response?.ok()).toBeTruthy();
  await expect(page.getByTestId('dementia-clock')).toBeVisible();
  await expect(page.getByTestId('dementia-clock')).toHaveAttribute('data-clock-ready', 'true');
  await expect(page.getByTestId('song-list')).toBeVisible();
  await expect(page.locator('.jukebox')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByTestId('song-button').first()).toBeVisible();
}

test.describe('digital jukebox', () => {
  test.beforeEach(async ({ page }) => {
    if (!process.env.BASE_URL) {
      await page.route(/youtube\.com|ytimg\.com|googlevideo\.com|youtube-nocookie\.com/, (route) => route.abort());
    }
  });

  test('loads / with defaults and a live 12-hour clock', async ({ page }) => {
    await openJukebox(page);

    await expect(page).toHaveURL(/\/(?:\?.*)?$/);
    await expect(page.getByTestId('genre-country')).toHaveClass(/selected/);
    await expect(page.getByTestId('decade-1970')).toHaveClass(/selected/);
    await expect(page.getByTestId('year-1974')).toHaveClass(/selected/);
    await expect(page.getByTestId('song-button').first()).toHaveAttribute('data-song-title', 'I Love');

    const clockTime = page.getByTestId('clock-time');
    await expect(clockTime).toHaveText(/^(1[0-2]|[1-9]):[0-5]\d (AM|PM)$/);
    await expect(clockTime).not.toHaveText(/^0:/);

    const now = new Date();
    const hour12 = now.getHours() % 12 === 0 ? 12 : now.getHours() % 12;
    await expect(clockTime).toContainText(`${hour12}:`);
    await expect(page.getByTestId('playback-status')).toHaveText('Tap a song to play');

    const hydrationErrors = (page._jukeboxPageErrors || []).filter((text) => /hydration|mismatch/i.test(text));
    expect(hydrationErrors).toEqual([]);
  });

  test('redirects /jukebox and /jukebox/ to /', async ({ page, request }) => {
    for (const path of ['/jukebox', '/jukebox/']) {
      const redirect = await request.get(new URL(path, `${siteOrigin()}/`).toString(), {
        maxRedirects: 0,
      });
      expect([301, 302, 307, 308]).toContain(redirect.status());
      expect(redirect.headers().location).toMatch(/\/$/);

      await page.goto(path);
      await expect(page).toHaveURL(/\/(?:\?.*)?$/);
      await expect(page.locator('.jukebox')).toBeVisible();
    }
  });

  test('loads /about with the project description and a link to the jukebox', async ({ page }) => {
    const response = await page.goto('/about');
    expect(response?.ok()).toBeTruthy();
    await expect(page.getByRole('heading', { name: 'digital-jukebox' })).toBeVisible();
    await expect(page.getByText('My 94 & 96-year-old parents want to purchase a Jukebox')).toBeVisible();
    const jukeboxLink = page.locator('a[href="/"]').filter({ has: page.locator('img[alt="Image of an old-fashioned jukebox"]') });
    await expect(jukeboxLink).toBeVisible();
    await jukeboxLink.click();
    await expect(page).toHaveURL(/\/(?:\?.*)?$/);
    await expect(page.locator('.jukebox')).toBeVisible();
  });

  test('starts playback from a single song tap without a second tap on the player', async ({ page }) => {
    await openJukebox(page);
    await page.getByTestId('song-button').first().click();
    await expect(page.getByTestId('playback-status')).toHaveText(/Now playing|Loading song/);
    await expect(page.getByTestId('player-song-title')).toContainText('I Love');
    await expect(page.getByTestId('playback-status')).not.toHaveText('Tap a song to play');
    await expect(page.getByTestId('playback-status')).not.toHaveText('Paused');
  });

  test('taps Genre → Decade → Year → Song, including genre-switch and 1951 rank-gap regressions', async ({ page }) => {
    await openJukebox(page);

    await page.getByTestId('genre-top-100-songs').click();
    await expect(page.getByTestId('song-button').first()).toHaveAttribute('data-song-title', 'Kung Fu Fighting');

    await page.getByTestId('decade-1950').click();
    await page.getByTestId('year-1951').click();
    await expect(page.getByTestId('song-list')).toContainText('Orange Colored Sky');

    const orange = page.locator('[data-testid="song-button"][data-song-title="Orange Colored Sky"]');
    await orange.scrollIntoViewIfNeeded();
    await orange.click();
    await expect(orange).toHaveClass(/selected/);
    await expect(page.getByTestId('now-playing')).toContainText('Orange Colored Sky');
    await expect(page.getByTestId('now-playing')).not.toContainText('My Truly Truly Fair');
    await expect(page.getByTestId('player-song-title')).toContainText('Orange Colored Sky');
  });

  test('plays the tapped duplicate-rank song', async ({ page }) => {
    await openJukebox(page);
    await page.getByTestId('genre-rock').click();
    await page.getByTestId('decade-2010').click();
    await page.getByTestId('year-2012').click();

    const soldiers = page.locator('[data-testid="song-button"][data-song-title="Soldiers"]');
    await soldiers.scrollIntoViewIfNeeded();
    await soldiers.click();
    await expect(soldiers).toHaveClass(/selected/);
    await expect(page.getByTestId('now-playing')).toContainText('Soldiers');
    await expect(page.getByTestId('now-playing')).not.toContainText('Settle Down');
  });

  test('keeps playback active while browsing', async ({ page }) => {
    await openJukebox(page);
    await page.getByTestId('song-button').first().click();
    await expect(page.getByTestId('now-playing')).toContainText('I Love');
    await expect(page.getByTestId('playback-status')).not.toHaveText('Tap a song to play');

    await page.getByTestId('genre-top-100-songs').click();
    await expect(page.getByTestId('song-button').first()).toHaveAttribute('data-song-title', 'Kung Fu Fighting');
    await expect(page.getByTestId('now-playing')).toContainText('I Love');
    await expect(page.getByTestId('player-song-title')).toContainText('I Love');

    await page.getByTestId('year-1975').click();
    await expect(page.getByTestId('now-playing')).toContainText('I Love');
  });

  test('shows unavailable songs clearly without removing them from the list', async ({ page }) => {
    await openJukebox(page);
    await page.getByTestId('genre-rnb').click();
    await page.getByTestId('decade-1980').click();
    await page.getByTestId('year-1985').click();

    const unavailable = page.locator('[data-testid="song-button"][data-song-rank="25"]');
    await unavailable.scrollIntoViewIfNeeded();
    await expect(unavailable).toBeVisible();
    await expect(unavailable.getByTestId('unavailable-label')).toHaveText('Not currently available');

    await unavailable.click();
    await expect(page.getByTestId('playback-status')).toHaveText('Not currently available');
    await expect(page.getByTestId('player-unavailable')).toHaveText('Not currently available');
  });

  test('uses large semantic controls, song paging, and external playback buttons', async ({ page }) => {
    await openJukebox(page);

    const genre = page.getByTestId('genre-country');
    const decade = page.getByTestId('decade-1970');
    const year = page.getByTestId('year-1974');
    for (const control of [genre, decade, year]) {
      const box = await control.boundingBox();
      expect(box?.height || 0).toBeGreaterThanOrEqual(68);
    }

    const song = page.getByTestId('song-button').first();
    await expect(song).toHaveJSProperty('tagName', 'BUTTON');
    await expect(song).toHaveAttribute('aria-pressed', 'false');

    await expect(page.getByTestId('song-page-down')).toBeEnabled();
    await page.getByTestId('song-page-down').click();
    await expect.poll(async () => page.getByTestId('song-list').evaluate((el) => el.scrollTop)).toBeGreaterThan(100);

    await page.getByTestId('song-page-up').click();
    await expect.poll(async () => page.getByTestId('song-list').evaluate((el) => el.scrollTop)).toBeLessThan(20);

    await song.click();
    await expect(song).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('playback-controls')).toBeVisible();
    await expect(page.getByTestId('volume-readout')).toContainText('Volume');
    await expect(page.getByTestId('control-play-pause')).toHaveText(/Pause|Play/);

    await page.getByTestId('control-play-pause').click();
    await expect(page.getByTestId('playback-status')).toHaveText(/Paused|Now playing/);
    await page.getByTestId('control-stop').click();
    await expect(page.getByTestId('playback-status')).toHaveText('Stopped');
    await page.getByTestId('control-volume-down').click();
    await expect(page.getByTestId('volume-readout')).toHaveText('Volume 70%');
    await page.getByTestId('control-volume-up').click();
    await expect(page.getByTestId('volume-readout')).toHaveText('Volume 80%');
  });

  test('shows a large offline banner when the browser goes offline', async ({ page, context }) => {
    await openJukebox(page);
    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await expect(page.getByTestId('offline-banner')).toHaveText('No internet connection');
    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(page.getByTestId('offline-banner')).toHaveCount(0);
  });
});
