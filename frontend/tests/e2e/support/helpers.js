import { expect } from '@playwright/test';

// Shared helpers for the end-to-end specs. The backend runs with its development-only
// /auth/dev/login endpoint enabled, so tests can sign in without Google OAuth.

export const FRONTEND_URL = 'http://localhost:3000';
export const API_URL = 'http://localhost:5154';

// Seeded local games that have a catalog entry. Their detail pages resolve from the
// local database without importing from MobyGames, so they work offline.
export const GAMES = {
  zelda1: { slug: 'the-legend-of-zelda', title: 'The Legend of Zelda' },
  linkToThePast: { slug: 'a-link-to-the-past', title: 'The Legend of Zelda: A Link to the Past' },
  ocarina: { slug: 'ocarina-of-time', title: 'The Legend of Zelda: Ocarina of Time' },
  breathOfTheWild: { slug: 'breath-of-the-wild', title: 'The Legend of Zelda: Breath of the Wild' },
  tearsOfTheKingdom: { slug: 'tears-of-the-kingdom', title: 'The Legend of Zelda: Tears of the Kingdom' },
};

// A fresh identity per test keeps runs independent of each other and of data left by
// earlier runs against the same database.
export function uniqueUser(prefix) {
  const subjectId = `e2e-${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

  return {
    subjectId,
    displayName: `E2E ${subjectId}`,
    email: `${subjectId}@tests.local`,
  };
}

export function devLoginUrl(user, returnTo) {
  const url = new URL('/auth/dev/login', API_URL);
  url.searchParams.set('subjectId', user.subjectId);
  url.searchParams.set('displayName', user.displayName);
  url.searchParams.set('email', user.email);
  url.searchParams.set('returnTo', returnTo);
  return url.toString();
}

// Signs in through the dev login endpoint and lands on returnPath.
export async function loginAs(page, user, returnPath = '/dashboard') {
  await page.goto(devLoginUrl(user, `${FRONTEND_URL}${returnPath}`));
  await expect(page.getByText(`Logged in as ${user.displayName}`)).toBeVisible();
}

// The login page's button sends the browser to the backend's Google OAuth endpoint, which
// redirects back to /auth/callback. Google isn't reachable in tests, so this swaps that one
// hop for the dev login endpoint with the same /auth/callback return. Everything on the
// frontend side (storing returnTo, the callback page, the final navigation) runs for real.
export async function stubGoogleLogin(page, user) {
  await page.route(`${API_URL}/auth/login**`, (route) =>
    route.fulfill({
      status: 302,
      headers: { location: devLoginUrl(user, `${FRONTEND_URL}/auth/callback`) },
    }),
  );
}

// Matches a /login URL whose returnTo query parameter is the given path.
export function loginUrlWithReturnTo(returnTo) {
  return (url) => url.pathname === '/login' && url.searchParams.get('returnTo') === returnTo;
}

export function reactionTotal(page, label) {
  return page
    .locator('.game-detail__reaction-card')
    .filter({ has: page.getByRole('heading', { name: label, exact: true }) })
    .locator('.game-detail__reaction-total');
}

export function collectionCard(page, title) {
  return page.locator('.member-page__item-card').filter({
    has: page.getByRole('heading', { name: title, exact: true }),
  });
}
