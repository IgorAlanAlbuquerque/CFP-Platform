import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';
import type { SubmissionSummaryDTO } from 'shared-types';

const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const API = '**/api/submissions';

const SUBMISSIONS: SubmissionSummaryDTO[] = [
  { id: '1', name: 'Ana Souza', talkTitle: 'Signals na prática', isGDE: true },
  {
    id: '2',
    name: 'N'.repeat(100),
    talkTitle: 'T'.repeat(150),
    isGDE: false,
  },
];

const status = (page: Page) => page.getByRole('status');

async function reachLoading(page: Page): Promise<void> {
  // Never answered: the page stays in this state until the test ends.
  await page.route(API, () => undefined);
  await page.goto('/dashboard');
  await expect(status(page)).toHaveText('Carregando palestras…');
}

async function reachEmpty(page: Page): Promise<void> {
  await page.route(API, (route) => route.fulfill({ json: [] }));
  await page.goto('/dashboard');
  await expect(status(page)).toHaveText('Ainda não há palestras submetidas.');
}

async function reachError(page: Page): Promise<void> {
  await page.route(API, (route) => route.abort());
  await page.goto('/dashboard');
  await expect(page.getByRole('alert')).toBeVisible();
}

async function reachLoaded(page: Page): Promise<void> {
  await page.route(API, (route) => route.fulfill({ json: SUBMISSIONS }));
  await page.goto('/dashboard');
  await expect(page.getByRole('listitem')).toHaveCount(2);
}

/** Each state of the page, with the steps that lead to it. */
const STATES = {
  loading: reachLoading,
  empty: reachEmpty,
  error: reachError,
  loaded: reachLoaded,
};

for (const [state, reach] of Object.entries(STATES)) {
  test(`has no WCAG A or AA violation: ${state}`, async ({ page }) => {
    await reach(page);

    const { violations } = await new AxeBuilder({ page })
      .withTags(WCAG_AA)
      .analyze();
    expect(violations).toEqual([]);
  });

  test(`does not scroll sideways at 320 px: ${state}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await reach(page);

    const { content, visible } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      visible: document.documentElement.clientWidth,
    }));
    expect(content).toBeLessThanOrEqual(visible);
  });
}

test('goes to the dashboard, recovers from a failure and returns using only the keyboard', async ({
  page,
}) => {
  const { keyboard } = page;
  const expectVisibleFocus = async (target: Locator) => {
    await expect(target).toBeFocused();
    await expect(target).toHaveCSS('outline-style', 'solid');
  };
  await page.route(API, (route) => route.abort());
  await page.goto('/talks/new');
  await expect(page.getByLabel('Nome')).toBeVisible();

  // The global menu comes first in the tab order.
  for (let press = 0; press < 3; press++) {
    await keyboard.press('Tab');
  }
  await expectVisibleFocus(page.getByRole('link', { name: 'Dashboard' }));
  await keyboard.press('Enter');

  const title = page.getByRole('heading', { name: 'Palestras submetidas' });
  await expect(title).toBeFocused();
  await expect(page.getByRole('alert')).toBeVisible();

  await page.unroute(API);
  await page.route(API, (route) => route.fulfill({ json: SUBMISSIONS }));
  await keyboard.press('Tab');
  await expectVisibleFocus(
    page.getByRole('button', { name: 'Tentar novamente' }),
  );
  await keyboard.press('Enter');
  await expect(title).toBeFocused();
  await expect(status(page)).toHaveText('2 palestras submetidas');

  const talksLink = page.getByRole('link', { name: 'Cadastro de Palestra' });
  for (let press = 0; press < 3; press++) {
    await keyboard.press('Tab');
    if (await talksLink.evaluate((link) => link === document.activeElement)) {
      break;
    }
  }
  await expectVisibleFocus(talksLink);
  await keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Submeter palestra' }),
  ).toBeFocused();
});
