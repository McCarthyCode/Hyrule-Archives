import { expect, test } from '@playwright/test';
import { FRONTEND_URL, GAMES, loginAs, reactionTotal, uniqueUser } from './support/helpers';

// Reactions, the personal activity timeline, public trends and the SignalR live feed.

test('signed-in user can like a game, switch to dislike, and see it in their activity', async ({ page }) => {
  const user = uniqueUser('reactions');
  const game = GAMES.ocarina;
  await loginAs(page, user, `/games/${game.slug}`);

  const likes = reactionTotal(page, 'Likes');
  const dislikes = reactionTotal(page, 'Dislikes');
  await expect(page.getByRole('button', { name: 'Like', exact: true })).toBeEnabled();
  const likesBefore = Number(await likes.textContent());
  const dislikesBefore = Number(await dislikes.textContent());

  await page.getByRole('button', { name: 'Like', exact: true }).click();
  await expect(likes).toHaveText(String(likesBefore + 1));
  await expect(dislikes).toHaveText(String(dislikesBefore));

  // One reaction per user: switching moves the vote rather than adding a second one.
  await page.getByRole('button', { name: 'Dislike', exact: true }).click();
  await expect(likes).toHaveText(String(likesBefore));
  await expect(dislikes).toHaveText(String(dislikesBefore + 1));

  await page.goto('/my-activity');
  await expect(page.getByRole('heading', { name: 'Activity timeline' })).toBeVisible();
  await expect(page.getByText(`${user.displayName} liked ${game.title}.`)).toBeVisible();
  await expect(page.getByText(`${user.displayName} disliked ${game.title}.`)).toBeVisible();

  // Reactions are public, so they also reach the trends page's recent activity.
  await page.goto('/trends');
  await expect(page.getByText(`${user.displayName} disliked ${game.title}.`)).toBeVisible();
});

test('the live feed shows activity from another user without a reload', async ({ browser, page }) => {
  const viewer = uniqueUser('live-viewer');
  const author = uniqueUser('live-author');
  const game = GAMES.breathOfTheWild;

  await loginAs(page, viewer, '/community/live');
  await expect(page.getByRole('heading', { name: 'Live community activity' })).toBeVisible();
  await expect(page.getByText('Live status: connected')).toBeVisible();

  const authorContext = await browser.newContext({ baseURL: FRONTEND_URL });
  try {
    const authorPage = await authorContext.newPage();
    await loginAs(authorPage, author, `/games/${game.slug}`);

    const comment = `E2E live comment ${author.subjectId}`;
    await authorPage.getByRole('textbox').fill(comment);
    await authorPage.getByRole('button', { name: 'Post' }).click();
    await expect(authorPage.getByText(comment)).toBeVisible();
  } finally {
    await authorContext.close();
  }

  // The viewer's page was never reloaded, so this can only arrive over SignalR.
  await expect(page.getByText(`${author.displayName} commented on ${game.title}.`)).toBeVisible();
  await expect(page.getByText('Live status: connected')).toBeVisible();
});
