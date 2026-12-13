import { expect, test } from '@playwright/test';
import { API_URL, GAMES } from './support/helpers';

// Public browsing: the home page, the catalog, game detail pages and client-side routing.
// These are the flows a router, React or API client upgrade is most likely to break.

test('visitor can browse from home to the catalog to a game and back', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome to The Hyrule Archives' })).toBeVisible();

  await page.getByRole('link', { name: 'View games' }).click();
  await expect(page).toHaveURL(/\/games$/);
  await expect(page.getByRole('heading', { name: 'Official Legend of Zelda games' })).toBeVisible();
  await expect(page.getByRole('heading', { name: GAMES.zelda1.title, exact: true })).toBeVisible();
  await expect(page.locator('.game-card')).not.toHaveCount(0);

  await page.getByRole('link', { name: `${GAMES.ocarina.title} box art` }).click();
  await expect(page).toHaveURL(new RegExp(`/games/${GAMES.ocarina.slug}$`));
  await expect(page.getByRole('heading', { level: 1, name: GAMES.ocarina.title })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Likes', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Recent Comments:' })).toBeVisible();
  await expect(page.getByText('You must be logged in before posting a comment.')).toBeVisible();

  // Browser history must move between client-side routes and re-render each page.
  await page.goBack();
  await expect(page).toHaveURL(/\/games$/);
  await expect(page.getByRole('heading', { name: 'Official Legend of Zelda games' })).toBeVisible();

  await page.goForward();
  await expect(page).toHaveURL(new RegExp(`/games/${GAMES.ocarina.slug}$`));
  await expect(page.getByRole('heading', { level: 1, name: GAMES.ocarina.title })).toBeVisible();
});

test('primary navigation reaches each public page', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Primary navigation' });

  await nav.getByRole('link', { name: 'Trends' }).click();
  await expect(page).toHaveURL(/\/trends$/);
  await expect(page.getByRole('heading', { name: 'Legend of Zelda community trends' })).toBeVisible();
  for (const leaderboard of ['Trending games', 'Most favorited games', 'Most commented games', 'Most liked games']) {
    await expect(page.getByRole('heading', { name: leaderboard })).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Recent public activity' })).toBeVisible();

  await nav.getByRole('link', { name: 'Games' }).click();
  await expect(page).toHaveURL(/\/games$/);
  await expect(page.getByRole('heading', { name: 'Official Legend of Zelda games' })).toBeVisible();

  await page.getByRole('link', { name: 'The Hyrule Archives logo' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Welcome to The Hyrule Archives' })).toBeVisible();
});

test('a game detail deep link survives a full reload', async ({ page }) => {
  await page.goto(`/games/${GAMES.zelda1.slug}`);
  await expect(page.getByRole('heading', { level: 1, name: GAMES.zelda1.title })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: GAMES.zelda1.title })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Like', exact: true })).toBeVisible();
});

test('an unknown route redirects to the home page', async ({ page }) => {
  await page.goto('/this-route-does-not-exist');

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Welcome to The Hyrule Archives' })).toBeVisible();
});

test('an unknown game slug shows a not-found message', async ({ page }) => {
  await page.goto('/games/not-a-real-zelda-game');

  await expect(page.getByRole('alert')).toHaveText('This Zelda game could not be found in the catalog.');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0);
});

test('the catalog shows a clear error when the backend cannot be reached', async ({ page }) => {
  await page.route(`${API_URL}/api/catalog/zelda`, (route) => route.abort('connectionrefused'));

  await page.goto('/games');

  await expect(page.getByRole('alert')).toContainText('Unable to reach the backend.');
  await expect(page.locator('.game-card')).toHaveCount(0);
});
