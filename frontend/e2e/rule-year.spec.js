import { test, expect } from '@playwright/test';

const LAST_2026 = '2026-12-31T23:59:00+08:00';
const EARLY = '2026-12-25T12:00:00+08:00';
test.beforeEach(async ({ page }) => {
  await page.route('**/api/feedback', route => route.abort());
});

test('the prohibited list opens on 2027 early, says when it starts, and becomes current at Taiwan midnight', async ({ page }) => {
  await page.clock.install({ time: new Date(LAST_2026) });
  await page.goto('/prohibited-list');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('2027 禁用清單');
  await expect(page.getByRole('button', { name: '2027 年版（2027-01-01 生效）' })).toHaveAttribute('aria-pressed', 'true');
  const early = page.getByText('2027 年版自 2027-01-01 生效；在此之前的比賽與用藥，請切換到 2026 年版核對。');
  await expect(early).toBeVisible();
  const search = page.getByRole('textbox', { name: '搜尋禁用物質' });
  await search.fill('seladelpar');
  await expect(page.getByRole('status')).toContainText('1 / 14');

  await page.getByRole('button', { name: '2026 年版（現行）' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('2026 禁用清單');
  await expect(page.getByRole('status')).toContainText('0 / 14');
  await expect(early).toHaveCount(0);

  await page.reload();
  await expect(early).toBeVisible();
  await page.clock.fastForward(61000);
  await expect(page.getByRole('button', { name: '2027 年版（現行）' })).toHaveAttribute('aria-pressed', 'true');
  await expect(early).toHaveCount(0);
});

test('TUE guidance and shared sources already use the 2027 rules', async ({ page }) => {
  await page.clock.install({ time: new Date(EARLY) });
  await page.goto('/tue?tab=application');
  await expect(page.getByText('ISTUE 2027 第 4.3 條列出五種可以事後申請的情形：')).toBeVisible();
  await page.goto('/learning?role=athlete');
  await expect(page.getByRole('link', { name: /WADA 2027 禁用清單/ })).toBeVisible();
});

test('quiz scores by the 2027 rules and discloses the withheld question', async ({ page }) => {
  await page.clock.install({ time: new Date(EARLY) });
  await page.goto('/quiz');
  await expect(page.getByText('1 題來源或版本待更新，目前不提供答案與計分。')).toBeVisible();
  await page.getByRole('button', { name: /情境題/ }).click();
  await page.getByRole('button', { name: '不算運動禁藥' }).click();
  await expect(page.getByText(/2027 禁用清單／監控計畫 · 已核對列明來源/)).toBeVisible();
});

test('drug assessment defaults to 2027 and still accepts an earlier date of use', async ({ page }) => {
  await page.clock.install({ time: new Date(EARLY) });
  await page.goto('/drug-search');
  await expect(page.getByRole('button', { name: '查詢', exact: true })).toBeEnabled();
  await page.getByLabel('商品名、成分或許可證字號', { exact: true }).fill('PREDNISOLONE');
  await page.getByRole('button', { name: '查詢', exact: true }).click();
  await page.getByRole('region', { name: '藥品搜尋結果' }).getByRole('button').first().click();
  await expect(page.locator('#drug-detail-heading')).toBeVisible();
  const detail = page.locator('section[aria-labelledby="drug-detail-heading"]');
  await page.getByRole('combobox', { name: '給藥途徑', exact: true }).selectOption('vaginal');
  const date = page.getByLabel('使用日期', { exact: true });
  await expect(date).toHaveValue('2027-01-01');
  await expect(detail.getByText(/· WADA 2027/).first()).toBeVisible();
  await expect(detail.getByRole('link', { name: /WADA 2027 原始清單/ })).toBeVisible();
  await date.fill('2026-12-25');
  await expect(detail.getByText(/· WADA 2026/).first()).toBeVisible();
});
