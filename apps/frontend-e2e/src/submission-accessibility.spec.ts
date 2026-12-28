import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';

const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const sendButton = (page: Page) =>
  page.getByRole('button', { name: 'Enviar proposta' });
const confirmation = (page: Page) =>
  page.getByRole('heading', { name: 'Proposta recebida' });

async function fillValid(page: Page): Promise<void> {
  await page.getByLabel('Nome').fill('Ana Souza');
  await page.getByLabel('E-mail').fill('ana@example.com');
  await page.getByLabel('Título da palestra').fill('Signals na prática');
}

async function reachInitial(page: Page): Promise<void> {
  await expect(sendButton(page)).toBeDisabled();
}

async function reachFieldErrors(page: Page): Promise<void> {
  for (const label of ['Nome', 'E-mail', 'Título da palestra']) {
    await page.getByLabel(label).focus();
    await page.getByLabel(label).blur();
  }
  await expect(page.getByText(/^\s*Informe /)).toHaveCount(3);
}

async function reachSubmitting(page: Page): Promise<void> {
  // Never answered: the page stays in this state until the test ends.
  await page.route('**/api/submissions', () => undefined);
  await fillValid(page);
  await sendButton(page).click();
  await expect(page.getByRole('status')).toHaveText('Enviando proposta…');
}

async function reachSuccess(page: Page): Promise<void> {
  await fillValid(page);
  await sendButton(page).click();
  await expect(confirmation(page)).toBeFocused();
}

async function reachFailure(page: Page): Promise<void> {
  await page.route('**/api/submissions', (route) => route.abort());
  await fillValid(page);
  await sendButton(page).click();
  await expect(page.getByRole('alert')).toBeFocused();
}

/** Each state of the page, with the steps that lead to it. */
const STATES = {
  initial: reachInitial,
  'field errors': reachFieldErrors,
  submitting: reachSubmitting,
  success: reachSuccess,
  failure: reachFailure,
};

for (const [state, reach] of Object.entries(STATES)) {
  test(`has no WCAG A or AA violation: ${state}`, async ({ page }) => {
    await page.goto('/talks/new');
    await reach(page);

    const { violations } = await new AxeBuilder({ page })
      .withTags(WCAG_AA)
      .analyze();
    expect(violations).toEqual([]);
  });

  test(`does not scroll sideways at 320 px: ${state}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/talks/new');
    await reach(page);

    const { content, visible } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      visible: document.documentElement.clientWidth,
    }));
    expect(content).toBeLessThanOrEqual(visible);
  });
}

test('completes a submission, correcting an error, using only the keyboard', async ({
  page,
}) => {
  const { keyboard } = page;
  const expectVisibleFocus = async (target: Locator) => {
    await expect(target).toBeFocused();
    await expect(target).toHaveCSS('outline-style', 'solid');
  };
  const name = page.getByLabel('Nome');
  const email = page.getByLabel('E-mail');
  const title = page.getByLabel('Título da palestra');
  const gde = page.getByLabel('Sou Google Developer Expert (GDE)');

  await page.goto('/talks/new');
  await expect(sendButton(page)).toBeVisible();

  // The global menu comes first in the tab order.
  await keyboard.press('Tab');
  await expectVisibleFocus(
    page.getByRole('link', { name: 'Cadastro de Evento' }),
  );
  await keyboard.press('Tab');
  await expectVisibleFocus(
    page.getByRole('link', { name: 'Cadastro de Palestra' }),
  );
  await keyboard.press('Tab');
  await expectVisibleFocus(page.getByRole('link', { name: 'Dashboard' }));

  await keyboard.press('Tab');
  await expectVisibleFocus(name);
  await keyboard.type('Ana Souza');

  await keyboard.press('Tab');
  await expectVisibleFocus(email);
  await keyboard.type('ana@');

  await keyboard.press('Tab');
  await expectVisibleFocus(title);
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAccessibleDescription(/Informe um e-mail válido/);
  await keyboard.type('Signals na prática');

  await keyboard.press('Shift+Tab');
  await expectVisibleFocus(email);
  await keyboard.press('End');
  await keyboard.type('example.com');
  await expect(email).not.toHaveAttribute('aria-invalid');

  await keyboard.press('Tab');
  await keyboard.press('Tab');
  await expectVisibleFocus(gde);
  await keyboard.press('Space');
  await expect(gde).toBeChecked();

  await keyboard.press('Tab');
  await expectVisibleFocus(sendButton(page));
  await keyboard.press('Enter');
  await expect(confirmation(page)).toBeFocused();

  await keyboard.press('Tab');
  await expectVisibleFocus(
    page.getByRole('button', { name: 'Submeter outra palestra' }),
  );
  await keyboard.press('Enter');
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('');
});
