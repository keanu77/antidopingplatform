import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { routesMeta, SITE_URL, caseMeta } from '../frontend/src/data/routeMeta.js';
const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const escape = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cases = JSON.parse(read('data/cases.json'));
const directory = path => path === "/" ? "/" : path + "/";
const pages = [...routesMeta.map(r => r.path), ...cases.map(c => caseMeta(c).path)];
const expected = new Set(pages.map(path => SITE_URL + directory(path)));
const locations = xml => Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1]);
const sitemap = locations(read("frontend/dist/sitemap.xml"));
assert.equal(sitemap.length, pages.length, "Expected one URL per page");
assert.deepEqual(new Set(sitemap), expected, "Sitemap must use the final directory URLs");
for (const url of locations(read("frontend/public/sitemap.xml"))) assert.ok(expected.has(url), url);
function checkPage(html, path) {
  const url = SITE_URL + directory(path);
  assert.equal((html.match(/rel="canonical"/g) || []).length, 1, path);
  assert.ok(html.includes(`rel="canonical" href="${url}"`), path);
  assert.ok(html.includes(`property="og:url" content="${url}"`), path);
  assert.doesNotMatch(html, /<meta[^>]*name="robots"[^>]*noindex/i, path);
  for (const [, href] of html.matchAll(/<a\b[^>]*?\bhref="([^"]+)"/gi)) {
    const link = new URL(href, url);
    if (link.origin !== SITE_URL) continue;
    assert.ok(expected.has(SITE_URL + link.pathname), `${path} links to a redirect or missing page: ${href}`);
  }
}
for (const route of routesMeta) {
  const html = read(`frontend/dist${route.path === '/' ? '' : route.path}/index.html`);
  assert.ok(html.includes(`<title>${escape(route.title)}</title>`), route.path);
  checkPage(html, route.path);
  assert.ok(html.includes('<main'), route.path);
}
for (const item of cases) {
  const html = read(`frontend/dist/cases/${item.id}/index.html`);
  checkPage(html, caseMeta(item).path);
  assert.ok(html.includes(`<title>${escape(caseMeta(item).title)}</title>`), item.id);
  assert.ok(html.includes(escape(item.review.scope)), `${item.id}: scope`);
  for (const note of item.review.auditNotes || []) assert.ok(html.includes(escape(note)), `${item.id}: audit note`);
  for (const field of item.review.sourceComparison?.unresolvedSourceFields || []) assert.ok(html.includes(escape(field)), `${item.id}: pending field`);
  if (item.review.sourceComparison?.claimsChangedAfterReview) assert.ok(html.includes('公開文字於來源對讀後有變更'), item.id);
}
for (const [path, texts] of [
  ['drug-search', ['輸入藥袋上的商品名、英文成分或許可證字號', '找到正確商品', '確認每個成分', '核對使用條件', '查無資料不代表可用', '到 TADA 官方系統核對']],
  ['learning', ['我已完成', '準備清單', '個人健康資料']],
  ['editorial-policy', ['利益關係', '回報內容問題', '核對中']],
  ['tue', ['醫療必要', '替代治療']],
  ['testing-process', ['通知', '未成年', 'DCO']],
]) for (const text of texts) assert.ok(read(`frontend/dist/${path}/index.html`).includes(text), `${path}: ${text}`);
assert.ok(read('frontend/dist/404.html').includes('content="noindex, follow"'));
assert.doesNotMatch(read('frontend/dist/_redirects'), /\*.*200/);
const redirects = read("frontend/dist/_redirects").trim().split("\n");
for (const [from, to] of Object.entries(JSON.parse(read("data/case-aliases.json")))) {
  assert.ok(expected.has(SITE_URL + "/cases/" + to + "/"));
  for (const suffix of ["", "/"]) {
    assert.ok(redirects.includes(`/cases/${from}${suffix} /cases/${to}/ 301`), `alias ${from}${suffix}`);
  }
}
for (const path of ['herbal-search', 'supplement-search', 'product-data']) {
  assert.ok(!existsSync(new URL(`frontend/dist/${path}`, root)), `${path}: retired catalog must not be deployed`);
}
console.log(`Built HTML: ${routesMeta.length} routes + ${cases.length} case scopes/notes + 404 passed.`);
