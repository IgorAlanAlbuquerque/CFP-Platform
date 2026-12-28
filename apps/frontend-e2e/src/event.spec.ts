import { expect, type Page, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const nameField = (page: Page) => page.getByLabel('Nome');
const addressField = (page: Page) => page.getByLabel('Endereço');
const capacityField = (page: Page) => page.getByLabel('Capacidade');
const dateField = (page: Page) => page.getByLabel('Data');
const saveButton = (page: Page) =>
  page.getByRole('button', { name: 'Cadastrar evento' });
const confirmation = (page: Page) =>
  page.getByRole('heading', { name: 'Evento cadastrado' });

async function fillValid(page: Page): Promise<void> {
  await nameField(page).fill('Centro de Convenções');
  await addressField(page).fill('Rua das Flores, 100');
  await capacityField(page).fill('500');
  await dateField(page).fill('2026-12-31');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/event/new');
});

test('registers an event, shows the confirmation and starts another one', async ({
  page,
}) => {
  await expect(saveButton(page)).toBeDisabled();
  await fillValid(page);
  await expect(saveButton(page)).toBeEnabled();

  const responsePromise = page.waitForResponse('**/api/events');
  await saveButton(page).click();
  const response = await responsePromise;
  expect(response.status()).toBe(201);
  expect(await response.json()).toEqual({
    nome: 'Centro de Convenções',
    endereco: 'Rua das Flores, 100',
    capacidade: 500,
    data: '2026-12-31',
  });

  await expect(confirmation(page)).toBeVisible();
  await expect(page.getByText('Centro de Convenções')).toBeVisible();

  await page.getByRole('button', { name: 'Cadastrar outro evento' }).click();
  await expect(nameField(page)).toHaveValue('');
  await expect(addressField(page)).toHaveValue('');
  await expect(capacityField(page)).toHaveValue('');
  await expect(dateField(page)).toHaveValue('');
  await expect(saveButton(page)).toBeDisabled();
});

test('explains an invalid field until it is corrected', async ({ page }) => {
  await fillValid(page);
  await capacityField(page).fill('0');
  await capacityField(page).blur();

  const error = page.getByText('Informe uma capacidade inteira');
  await expect(error).toBeVisible();
  await expect(saveButton(page)).toBeDisabled();

  await capacityField(page).fill('250');
  await expect(error).toBeHidden();

  await saveButton(page).click();
  await expect(confirmation(page)).toBeVisible();
});

test('keeps the data after a network failure and allows a new attempt', async ({
  page,
}) => {
  await fillValid(page);
  await page.route('**/api/events', (route) => route.abort());
  await saveButton(page).click();

  await expect(page.getByRole('alert')).toContainText('tente novamente');
  await expect(nameField(page)).toHaveValue('Centro de Convenções');
  await expect(addressField(page)).toHaveValue('Rua das Flores, 100');
  await expect(capacityField(page)).toHaveValue('500');
  await expect(dateField(page)).toHaveValue('2026-12-31');

  await page.unroute('**/api/events');
  await saveButton(page).click();
  await expect(confirmation(page)).toBeVisible();
});

test('registers the event once when the first response is lost', async ({
  page,
}) => {
  const nome = `Evento ${randomUUID()}`;
  await fillValid(page);
  await nameField(page).fill(nome);
  await page.route('**/api/events', async (route) => {
    await route.fetch();
    await route.abort();
  });
  await saveButton(page).click();
  await expect(page.getByRole('alert')).toBeVisible();

  await page.unroute('**/api/events');
  await saveButton(page).click();
  await expect(confirmation(page)).toBeVisible();

  const response = await page.request.get('/api/events');
  const events: { nome: string }[] = await response.json();
  expect(events.filter((event) => event.nome === nome)).toHaveLength(1);
});

test('locks the fields while the event is being saved', async ({ page }) => {
  // Never answered: the page stays in this state until the test ends.
  await page.route('**/api/events', () => undefined);
  await fillValid(page);
  await saveButton(page).click();

  await expect(nameField(page)).toBeDisabled();
  await expect(addressField(page)).toBeDisabled();
  await expect(capacityField(page)).toBeDisabled();
  await expect(dateField(page)).toBeDisabled();
});

test('redirects the root address to the talk registration page', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page).toHaveURL('/talks/new');
  await expect(
    page.getByRole('heading', { name: 'Submeter palestra' }),
  ).toBeVisible();
});

test('shows a menu with exactly the three navigation options', async ({
  page,
}) => {
  const menu = page.getByRole('navigation', { name: 'Menu principal' });
  await expect(menu.getByRole('link')).toHaveText([
    'Cadastro de Evento',
    'Cadastro de Palestra',
    'Dashboard',
  ]);
  await expect(menu.getByRole('link', { name: 'Cadastro de Evento' })).toHaveAttribute(
    'href',
    '/event/new',
  );
  await expect(
    menu.getByRole('link', { name: 'Cadastro de Palestra' }),
  ).toHaveAttribute('href', '/talks/new');
  await expect(menu.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
    'href',
    '/dashboard',
  );
});
