import { expect, test } from '@playwright/test';
import { GAMES, collectionCard, loginAs, uniqueUser } from './support/helpers';

// The collection and favorites lifecycle: add, filter, favorite, open by local id,
// unfavorite and remove.

const game = GAMES.linkToThePast;

test('signed-in user can favorite, filter, unfavorite and remove a collection item', async ({ page }) => {
  const user = uniqueUser('favorites');
  await loginAs(page, user, `/games/${game.slug}`);

  await page.getByRole('button', { name: 'Add to my collection' }).click();
  await expect(page.getByText('Added to your collection.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Already in your collection' })).toBeDisabled();

  await page.getByRole('link', { name: 'Open my collection' }).click();
  await expect(page).toHaveURL(/\/my-collection$/);
  const card = collectionCard(page, game.title);
  await expect(card.getByText('Current status: Saved')).toBeVisible();
  await expect(card.getByText('Favorite: No')).toBeVisible();

  // Search and status filters narrow the list on the client.
  await page.getByRole('searchbox', { name: 'Search' }).fill('no game is called this');
  await expect(page.getByText('No collection items matched your current filters.')).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search' }).fill('link to the past');
  await expect(card).toBeVisible();
  await page.getByRole('combobox', { name: 'Status filter' }).selectOption('Completed');
  await expect(page.getByText('No collection items matched your current filters.')).toBeVisible();
  await page.getByRole('combobox', { name: 'Status filter' }).selectOption('All');
  await expect(card).toBeVisible();

  await card.getByRole('button', { name: 'Add favorite' }).click();
  await expect(card.getByText('Favorite: Yes')).toBeVisible();
  await expect(card.getByRole('button', { name: 'Remove favorite' })).toBeVisible();

  // The collection links to the detail page by local game id (/games/local/:id).
  await card.getByRole('link', { name: `open ${game.title}` }).click();
  await expect(page).toHaveURL(/\/games\/local\/[0-9a-f-]+$/);
  await expect(page.getByRole('heading', { level: 1, name: game.title })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Already in your collection' })).toBeDisabled();

  // The dashboard summarises collection and favorites.
  await page.goto('/dashboard');
  await expect(page.getByText('You currently have 1 saved Zelda games.')).toBeVisible();
  const favoritesCard = page.locator('.dashboard-page__card').filter({
    has: page.getByRole('heading', { name: 'Your favorites' }),
  });
  await expect(favoritesCard.getByText(game.title)).toBeVisible();

  await page.getByRole('link', { name: 'Open favorites' }).click();
  await expect(page).toHaveURL(/\/my-favorites$/);
  const favoriteCard = collectionCard(page, game.title);
  await expect(favoriteCard.getByText('Status: Saved')).toBeVisible();

  await favoriteCard.getByRole('button', { name: 'Remove favorite' }).click();
  await expect(page.getByText('You have not favorited any Zelda games yet.')).toBeVisible();

  await page.getByRole('link', { name: 'Back to collection' }).click();
  await expect(page).toHaveURL(/\/my-collection$/);
  await expect(card.getByText('Favorite: No')).toBeVisible();

  await card.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(page.getByText('No collection items matched your current filters.')).toBeVisible();

  await page.reload();
  await expect(page.getByText('No collection items matched your current filters.')).toBeVisible();
});
