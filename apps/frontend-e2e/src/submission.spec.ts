import { expect, type Page, test } from '@playwright/test';

const UUID = /[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/;

const nameField = (page: Page) => page.getByLabel('Nome');
const emailField = (page: Page) => page.getByLabel('E-mail');
const titleField = (page: Page) => page.getByLabel('Título da palestra');
const gdeField = (page: Page) =>
  page.getByLabel('Sou Google Developer Expert (GDE)');
const sendButton = (page: Page) =>
  page.getByRole('button', { name: 'Enviar proposta' });
const confirmation = (page: Page) =>
  page.getByRole('heading', { name: 'Proposta recebida' });

async function fillValid(page: Page): Promise<void> {
  await nameField(page).fill('Ana Souza');
  await emailField(page).fill('ana@example.com');
  await titleField(page).fill('Signals na prática');
  await gdeField(page).check();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/talks/new');
});

test('submits a talk, shows its id and starts another one', async ({
  page,
}) => {
  await expect(sendButton(page)).toBeDisabled();
  await fillValid(page);

  const responsePromise = page.waitForResponse('**/api/submissions');
  await sendButton(page).click();
  const response = await responsePromise;
  expect(response.status()).toBe(201);
  const { id } = await response.json();

  expect(id).toMatch(UUID);
  await expect(confirmation(page)).toBeVisible();
  await expect(page.getByText(id)).toBeVisible();

  await page.getByRole('button', { name: 'Submeter outra palestra' }).click();
  await expect(nameField(page)).toHaveValue('');
  await expect(emailField(page)).toHaveValue('');
  await expect(titleField(page)).toHaveValue('');
  await expect(gdeField(page)).not.toBeChecked();
  await expect(sendButton(page)).toBeDisabled();
});

test('explains an invalid field until it is corrected', async ({ page }) => {
  await fillValid(page);
  await emailField(page).fill('ana@');
  await emailField(page).blur();

  const error = page.getByText('Informe um e-mail válido');
  await expect(error).toBeVisible();
  await expect(sendButton(page)).toBeDisabled();

  await emailField(page).fill('ana@example.com');
  await expect(error).toBeHidden();

  await sendButton(page).click();
  await expect(confirmation(page)).toBeVisible();
});

test('keeps the data after a network failure and allows a new attempt', async ({
  page,
}) => {
  await fillValid(page);
  await page.route('**/api/submissions', (route) => route.abort());
  await sendButton(page).click();

  await expect(page.getByRole('alert')).toContainText('tente novamente');
  await expect(nameField(page)).toHaveValue('Ana Souza');
  await expect(emailField(page)).toHaveValue('ana@example.com');
  await expect(titleField(page)).toHaveValue('Signals na prática');
  await expect(gdeField(page)).toBeChecked();

  await page.unroute('**/api/submissions');
  await sendButton(page).click();
  await expect(confirmation(page)).toBeVisible();
  await expect(page.getByText(UUID)).toBeVisible();
});
