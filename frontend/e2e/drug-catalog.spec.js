import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/feedback", (route) => route.abort());
});

async function openDrug(page, license) {
  await page.goto("/drug-search");
  await expect(page.getByRole("button", { name: "查詢", exact: true })).toBeEnabled();
  await page.getByLabel("商品名、成分或許可證字號", { exact: true }).fill(license);
  await page.getByRole("button", { name: "查詢", exact: true }).click();
  const results = page.getByRole("region", { name: "藥品搜尋結果" });
  await expect(results).toContainText("1 筆許可證");
  await results.getByRole("button").first().click();
  await expect(page.locator("#drug-detail-heading")).toBeVisible();
}

test("riociguat remains conditional for CMAS, preserves deep links, and expires by year", async ({ page }) => {
  await openDrug(page, "衛部藥輸字第026414號");
  const detail = page.locator('section[aria-labelledby="drug-detail-heading"]');
  await page.getByRole("combobox", { name: "給藥途徑", exact: true }).selectOption("oral");
  await expect(detail.getByText("有使用條件，尚不能判定可用", { exact: true })).toHaveCount(2);
  await page.getByRole("combobox", { name: "運動項目", exact: true }).selectOption("自由潛水（CMAS）");
  await expect(detail.getByText(/Riociguat 的 CMAS 賽事適用範圍仍待裁定/)).toHaveCount(2);
  const url = page.url();
  await page.reload();
  await expect(page.locator("#drug-detail-heading")).toHaveText("愛定保肺膜衣錠2.5毫克");
  await expect(page).toHaveURL(url);
  await page.getByLabel("使用日期", { exact: true }).fill("2027-01-01");
  await expect(detail.getByText(/· WADA 2027/)).toHaveCount(2);
  await expect(detail.getByText("有使用條件，尚不能判定可用", { exact: true })).toHaveCount(2);
  await page.getByLabel("使用日期", { exact: true }).fill("2028-01-01");
  await expect(detail.getByText("超出規則適用年份，請重新查證", { exact: true })).toHaveCount(2);
});

test("Western product search retains the full mixture and restriction reminder", async ({ page }) => {
  await openDrug(page, "衛署藥輸字第023917號");
  await expect(page.locator("#drug-detail-heading")).toBeVisible();
  const detail = page.locator('section[aria-labelledby="drug-detail-heading"]');
  await expect(detail).toContainText("TRAMADOL");
  await expect(detail).toContainText("ACETAMINOPHEN");
  await expect(detail.getByText("含禁用成分，需專業確認", { exact: true })).toHaveCount(1);
});

test("ingredient details keep one optional TADA product link without repeated review prose", async ({ page }, testInfo) => {
  await openDrug(page, "衛署藥製字第005917號");
  const detail = page.locator('section[aria-labelledby="drug-detail-heading"]');
  await expect(detail).toContainText("CHLORZOXAZONE");
  await expect(detail).toContainText("ETHENZAMIDE");
  await expect(detail.locator('a[href*="check-antidoping.org.tw"]')).toHaveCount(1);
  await expect(detail.getByRole("link", { name: "前往 TADA 核對商品", exact: false })).toHaveAttribute("href", "https://www.check-antidoping.org.tw/inquiry.php?category=2");
  await expect(detail).not.toContainText("TADA 公開商品查詢");
  await expect(detail).not.toContainText("頁面／章節");
  await expect(detail).not.toContainText("依完整配方核對的單一化學成分");
  await expect(detail).not.toContainText("也不是 TADA 的原始判定");
  await expect(detail).toContainText("查無資料或成分未明，不代表可用");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await testInfo.attach("drug-detail", { body: await page.screenshot({ path: testInfo.outputPath("drug-detail.png"), fullPage: true }), contentType: "image/png" });
});

test("search only offers Western medicines while supplement education remains available", async ({ page, request }) => {
  await page.goto("/drug-search");
  await expect(page.getByRole("navigation", { name: "西藥查詢與禁用清單" })).toBeVisible();
  await expect(page.locator('a[href="/herbal-search"], a[href="/supplement-search"]')).toHaveCount(0);
  for (const path of ["/herbal-search", "/supplement-search", "/product-data/herbal/manifest.json", "/product-data/supplements/manifest.json"]) {
    expect((await request.get(path)).status()).toBe(404);
  }
  await page.goto("/education?tab=supplements");
  await expect(page.getByRole("tab", { name: "補充劑安全" })).toHaveAttribute("aria-selected", "true");
});

test("drug search is accessible, responsive and missing results do not imply permission", async ({ page }, testInfo) => {
  await page.goto("/drug-search");
  await expect(page.getByRole("button", { name: "查詢", exact: true })).toBeEnabled();
  const scan = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(scan.violations.filter((v) => ["serious", "critical"].includes(v.impact))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await testInfo.attach("drug-search", { body: await page.screenshot({ path: testInfo.outputPath("drug-search.png"), fullPage: true }), contentType: "image/png" });
  await page.getByLabel("商品名、成分或許可證字號", { exact: true }).fill("zzzzdoesnotexist");
  await page.getByRole("button", { name: "查詢", exact: true }).click();
  await expect(page.getByText(/查無資料不代表不含禁用物質/)).toBeVisible();
});

test("drug guidance is usable without JavaScript or catalog downloads", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    const response = await page.goto("/drug-search/");
    expect(response.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "西藥商品與禁用成分查詢" })).toBeVisible();
    await expect(page.getByText(/查無資料不代表可用/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "3. 核對使用條件" })).toBeVisible();
    await expect(page.getByRole("link", { name: "到 TADA 官方系統核對" })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://antidopingplatform.sportsmedicine.tw/drug-search/");
    await expect(page.locator('a[href="/prohibited-list/"]')).toHaveCount(1);
  } finally {
    await context.close();
  }
});

test("catalog failures keep guidance visible, block results and allow recovery", async ({ page }) => {
  let down = true;
  let attempts = 0;
  await page.route("**/drug-data/manifest.json", async route => {
    attempts++;
    if (down) await route.fulfill({ status: 503, body: "unavailable" });
    else await route.continue();
  });
  await page.goto("/drug-search/");
  await expect(page.getByRole("alert")).toContainText("無法下載");
  expect(attempts).toBe(2);
  await expect(page.getByRole("heading", { name: "2. 確認每個成分" })).toBeVisible();
  await expect(page.getByRole("link", { name: "到 TADA 官方系統核對" })).toBeVisible();
  const search = page.getByRole("button", { name: "查詢", exact: true });
  await expect(search).toBeDisabled();
  await expect(page.getByRole("region", { name: "藥品搜尋結果" })).toHaveCount(0);
  down = false;
  await page.getByRole("button", { name: "重新載入資料" }).click();
  await expect(search).toBeEnabled();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", "https://antidopingplatform.sportsmedicine.tw/drug-search/");
});
