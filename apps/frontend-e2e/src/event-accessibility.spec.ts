import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';

const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const saveButton = (page: Page) =>
  page.getByRole('button', { name: 'Cadastrar evento' });
const confirmation = (page: Page) =>
  page.getByRole('heading', { name: 'Evento cadastrado' });

async function fillValid(page: Page): Promise<void> {
  await page.getByLabel('Nome').fill('Centro de Convenções');
  await page.getByLabel('Endereço').fill('Rua das Flores, 100');
  await page.getByLabel('Capacidade').fill('500');
  await page.getByLabel('Data').fill('2026-12-31');
}

async function reachInitial(page: Page): Promise<void> {
  await expect(saveButton(page)).toBeDisabled();
}

async function reachFieldErrors(page: Page): Promise<void> {
  for (const label of ['Nome', 'Endereço', 'Capacidade', 'Data']) {
    await page.getByLabel(label).focus();
    await page.getByLabel(label).blur();
  }
  await expect(page.getByText(/^\s*Informe /)).toHaveCount(4);
}

async function reachSubmitting(page: Page): Promise<void> {
  // Never answered: the page stays in this state until the test ends.
  await page.route('**/api/events', () => undefined);
  await fillValid(page);
  await saveButton(page).click();
  await expect(page.getByRole('status')).toHaveText('Salvando evento…');
}

async function reachSuccess(page: Page): Promise<void> {
  await fillValid(page);
  await saveButton(page).click();
  await expect(confirmation(page)).toBeFocused();
}

async function reachFailure(page: Page): Promise<void> {
  await page.route('**/api/events', (route) => route.abort());
  await fillValid(page);
  await saveButton(page).click();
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
    await page.goto('/event/new');
    await reach(page);

    const { violations } = await new AxeBuilder({ page })
      .withTags(WCAG_AA)
      .analyze();
    expect(violations).toEqual([]);
  });

  test(`does not scroll sideways at 320 px: ${state}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/event/new');
    await reach(page);

    const { content, visible } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      visible: document.documentElement.clientWidth,
    }));
    expect(content).toBeLessThanOrEqual(visible);
  });
}

test('registers an event using only the keyboard', async ({ page }) => {
  const { keyboard } = page;
  const expectVisibleFocus = async (target: Locator) => {
    await expect(target).toBeFocused();
    await expect(target).toHaveCSS('outline-style', 'solid');
  };
  const name = page.getByLabel('Nome');
  const address = page.getByLabel('Endereço');
  const capacity = page.getByLabel('Capacidade');
  const date = page.getByLabel('Data');

  await page.goto('/event/new');
  await expect(saveButton(page)).toBeVisible();

  // The global menu comes first in the tab order.
  for (let press = 0; press < 3; press++) {
    await keyboard.press('Tab');
  }
  await expectVisibleFocus(page.getByRole('link', { name: 'Dashboard' }));

  await keyboard.press('Tab');
  await expectVisibleFocus(name);
  await keyboard.type('Centro de Convenções');

  await keyboard.press('Tab');
  await expectVisibleFocus(address);
  await keyboard.type('Rua das Flores, 100');

  await keyboard.press('Tab');
  await expectVisibleFocus(capacity);
  await keyboard.type('500');

  await keyboard.press('Tab');
  await expectVisibleFocus(date);
  await date.fill('2026-12-31');

  // A date input has one tab stop per segment before the next control.
  for (let press = 0; press < 4; press++) {
    await keyboard.press('Tab');
    if (
      await saveButton(page).evaluate(
        (button) => button === document.activeElement,
      )
    ) {
      break;
    }
  }
  await expectVisibleFocus(saveButton(page));
  await keyboard.press('Enter');
  await expect(confirmation(page)).toBeFocused();

  await keyboard.press('Tab');
  await expectVisibleFocus(
    page.getByRole('button', { name: 'Cadastrar outro evento' }),
  );
  await keyboard.press('Enter');
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('');
});
