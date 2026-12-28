import { randomUUID } from 'node:crypto';
import {
  type APIRequestContext,
  expect,
  type Page,
  test,
} from '@playwright/test';

const items = (page: Page) => page.getByRole('listitem');

// Other tests write to the same database, so titles are unique and the
// absolute total is never checked.
const uniqueTitle = (prefix: string) => `${prefix} ${randomUUID()}`;

async function create(
  request: APIRequestContext,
  talkTitle: string,
  isGDE: boolean,
): Promise<void> {
  const response = await request.post('/api/submissions', {
    data: { name: 'Ana Souza', email: 'ana@example.com', talkTitle, isGDE },
  });
  expect(response.status()).toBe(201);
}

test('lists the submissions, newest first, when opened directly', async ({
  page,
  request,
}) => {
  const older = uniqueTitle('Anterior');
  const newer = uniqueTitle('Recente');
  await create(request, older, false);
  await create(request, newer, true);

  await page.goto('/dashboard');

  const newerItem = items(page).filter({ hasText: newer });
  const olderItem = items(page).filter({ hasText: older });
  await expect(newerItem).toContainText('Ana Souza');
  await expect(newerItem).toContainText('Sim');
  await expect(olderItem).toContainText('Não');
  await expect(page.getByRole('status')).toHaveText(/palestras submetidas/);
  await expect(page.locator('body')).not.toContainText('ana@example.com');

  const titles = await page.getByRole('heading', { level: 2 }).allInnerTexts();
  expect(titles).toContain(newer);
  expect(titles.indexOf(newer)).toBeLessThan(titles.indexOf(older));
});

test('tells when there are no submissions', async ({ page }) => {
  await page.route('**/api/submissions', (route) => route.fulfill({ json: [] }));
  await page.goto('/dashboard');

  await expect(page.getByRole('status')).toHaveText(
    'Ainda não há palestras submetidas.',
  );
  await expect(items(page)).toHaveCount(0);
});

test('goes to the dashboard and back without submitting anything', async ({
  page,
}) => {
  const posts: string[] = [];
  page.on('request', (request) => {
    // Security software may inject requests of its own into the page.
    const { pathname } = new URL(request.url());
    if (request.method() === 'POST' && pathname.startsWith('/api/')) {
      posts.push(request.url());
    }
  });
  await page.goto('/');
  await page.getByLabel('Nome').fill('Ana Souza');

  await page.getByRole('link', { name: 'Ver palestras submetidas' }).click();
  await expect(page).toHaveURL('/dashboard');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Palestras submetidas' }),
  ).toBeFocused();

  await page.getByRole('link', { name: 'Submeter palestra' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByLabel('Nome')).toHaveValue('');
  expect(posts).toEqual([]);
});

test('shows a submission just confirmed', async ({ page }) => {
  const title = uniqueTitle('Recém-enviada');
  await page.goto('/');
  await page.getByLabel('Nome').fill('Ana Souza');
  await page.getByLabel('E-mail').fill('ana@example.com');
  await page.getByLabel('Título da palestra').fill(title);
  await page.getByRole('button', { name: 'Enviar proposta' }).click();
  await expect(
    page.getByRole('heading', { name: 'Proposta recebida' }),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Ver palestras submetidas' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
});

test('reports a failure and recovers with a new attempt', async ({ page }) => {
  await page.route('**/api/submissions', (route) => route.abort());
  await page.goto('/dashboard');

  await expect(page.getByRole('alert')).toContainText(
    'Não foi possível carregar as palestras',
  );
  await expect(page.locator('body')).not.toContainText('Ainda não há');

  await page.unroute('**/api/submissions');
  await page.getByRole('button', { name: 'Tentar novamente' }).click();
  await expect(page.getByRole('status')).toHaveText(/submetidas?\.?$/);
  await expect(page.getByRole('alert')).toHaveCount(0);
});
