import { expect, test } from '@playwright/test';

function jukeboxUrl() {
  const baseUrl = process.env.BASE_URL;
  if (!baseUrl) {
    return '/jukebox';
  }
  return baseUrl.endsWith('/jukebox') || baseUrl.endsWith('/jukebox/')
    ? baseUrl
    : new URL('/jukebox', baseUrl).toString();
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

  await page.goto(jukeboxUrl());
  await expect(page.getByTestId('dementia-clock')).toBeVisible();
  await expect(page.getByTestId('dementia-clock')).toHaveAttribute('data-clock-ready', 'true');
  await expect(page.getByTestId('song-list')).toBeVisible();
  await expect(page.locator('.jukebox')).toHaveAttribute('data-ready', 'true');
}

test.describe('digital jukebox', () => {
  test.beforeEach(async ({ page }) => {
    if (!process.env.BASE_URL) {
      await page.route(/youtube\.com|ytimg\.com|googlevideo\.com|youtube-nocookie\.com/, (route) => route.abort());
    }
  });

  test('loads /jukebox with defaults and a live 12-hour clock', async ({ page }) => {
    await openJukebox(page);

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
});
