import { expect, test } from '@playwright/test';
import { GAMES, loginAs, loginUrlWithReturnTo, stubGoogleLogin, uniqueUser } from './support/helpers';

// Sign-in, sign-out and route protection. The returnTo round trip runs the real login
// page, /auth/callback page and redirects; only the Google hop is stubbed.

const PROTECTED_ROUTES = ['/dashboard', '/my-collection', '/my-favorites', '/my-activity', '/community/live'];

test('every protected route sends a signed-out visitor to login with returnTo', async ({ page }) => {
  for (const path of PROTECTED_ROUTES) {
    await page.goto(path);

    await expect(page).toHaveURL(loginUrlWithReturnTo(path));
    await expect(page.getByRole('heading', { name: 'Sign in with Google' })).toBeVisible();
  }
});

test('signing in from a protected route returns to that route', async ({ page }) => {
  const user = uniqueUser('return-to');
  await stubGoogleLogin(page, user);

  await page.goto('/my-favorites');
  await expect(page).toHaveURL(loginUrlWithReturnTo('/my-favorites'));

  await page.getByRole('button', { name: 'OAuth 2.0 login' }).click();

  await expect(page).toHaveURL(/\/my-favorites$/);
  await expect(page.getByRole('heading', { name: 'My favorite Zelda games' })).toBeVisible();
  await expect(page.getByText(`Logged in as ${user.displayName}`)).toBeVisible();
});

test('a signed-out reaction on a game page sends the visitor to login and back to the game', async ({ page }) => {
  const user = uniqueUser('game-return-to');
  const gamePath = `/games/${GAMES.tearsOfTheKingdom.slug}`;
  await stubGoogleLogin(page, user);

  await page.goto(gamePath);
  await page.getByRole('button', { name: 'Like', exact: true }).click();
  await expect(page).toHaveURL(loginUrlWithReturnTo(gamePath));

  await page.getByRole('button', { name: 'OAuth 2.0 login' }).click();

  await expect(page).toHaveURL(new RegExp(`${gamePath}$`));
  await expect(page.getByRole('heading', { level: 1, name: GAMES.tearsOfTheKingdom.title })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Post' })).toBeVisible();
});

test('the session survives a full page reload', async ({ page }) => {
  const user = uniqueUser('reload');
  await loginAs(page, user, '/my-collection');

  await page.reload();

  await expect(page).toHaveURL(/\/my-collection$/);
  await expect(page.getByRole('heading', { name: 'My Zelda collection' })).toBeVisible();
  await expect(page.getByText(`Logged in as ${user.displayName}`)).toBeVisible();
});

test('the home route shows the dashboard when signed in and the landing page after logout', async ({ page }) => {
  const user = uniqueUser('home-route');
  await loginAs(page, user, '/');

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Your Zelda activity at a glance' })).toBeVisible();

  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('You are not currently logged in.')).toBeVisible();

  await page.getByRole('link', { name: 'The Hyrule Archives logo' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to The Hyrule Archives' })).toBeVisible();
});

test('after logout a protected route requires signing in again', async ({ page }) => {
  const user = uniqueUser('logout-protect');
  await loginAs(page, user, '/dashboard');

  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page).toHaveURL(/\/login$/);

  // A full load proves the server-side session is gone, not just the client state.
  await page.goto('/my-collection');
  await expect(page).toHaveURL(loginUrlWithReturnTo('/my-collection'));
});
