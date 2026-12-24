import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from '../frontend/node_modules/esbuild/lib/main.js';
import { assessLiveSubstances } from '../scripts/lib/live-evidence.mjs';
import { assessEvidence, registry } from '../shared/content-evidence.mjs';

const bundle = await build({ entryPoints: [fileURLToPath(new URL('../functions/api/[[path]].js', import.meta.url))], bundle: true, write: false, platform: 'node', format: 'esm' });
const { onRequest } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
async function servedSubstances(t, iso) {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(iso) });
  const request = new Request('https://example.test/api/tue/substances');
  const res = await onRequest({ request, env: {}, params: { path: ['tue', 'substances'] } });
  assert.equal(res.status, 200);
  const data = await res.json();
  t.mock.timers.reset();
  return data;
}

test('verification dates later than asOf fail closed for entry and version', () => {
  const entryVerified = registry.entries['drug:guanfacine'].verifiedAt;
  assert.equal(assessEvidence('drug:guanfacine', 'wada-2026', entryVerified).valid, true);
  const dayBefore = new Date(Date.parse(entryVerified) - 86400000).toISOString().slice(0, 10);
  const result = assessEvidence('drug:guanfacine', 'wada-2026', dayBefore);
  assert.equal(result.valid, false);
  assert.match(result.reason, /核對日期晚於目前日期/);
  for (const scope of ['entry', 'version']) {
    const copy = structuredClone(registry);
    const record = scope === 'entry' ? copy.entries['drug:guanfacine'] : copy.versions['wada-2026'];
    record.verifiedAt = '2026-11-01';
    assert.equal(assessEvidence('drug:guanfacine', 'wada-2026', '2026-10-31', copy).valid, false, scope);
    assert.equal(assessEvidence('drug:guanfacine', 'wada-2026', '2026-11-01', copy).valid, true, scope);
  }
});

// The production registry already carries the checked 2027 editions. Dropping
// them reproduces a year whose successor has not been reviewed yet.
function withoutNextEditions() {
  const copy = structuredClone(registry);
  for (const entry of Object.values(copy.entries)) delete entry.editions;
  return copy;
}

test('live check stays quiet across the boundary when the next year is already checked', async t => {
  for (const [iso, version] of [['2026-12-25T12:00:00Z', 'wada-2027'], ['2026-12-31T15:59:00Z', 'wada-2027'], ['2026-12-31T16:00:00Z', 'wada-2027'], ['2027-06-01T12:00:00Z', 'wada-2027']]) {
    const payload = await servedSubstances(t, iso);
    assert.equal(payload.substances.salbutamol.ruleVersion, version, iso);
    const result = assessLiveSubstances(payload);
    assert.deepEqual([result.errors, result.warnings], [[], []], iso);
    assert.equal(result.valid, 44);
    assert.equal(result.lastValidDate, '2027-12-31');
  }
});

test('live check warns when the last checked year is about to expire', async t => {
  const result = assessLiveSubstances(await servedSubstances(t, '2027-12-15T12:00:00Z'));
  assert.deepEqual(result.errors, []);
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /wada-2027 expires after 2027-12-31 \(16 day\(s\) left\)/);
});

test('live check still warns if the following year was never checked', () => {
  const served = { substances: { salbutamol: { s5ThresholdRule: true, evidence: { valid: true, evidenceId: 'drug:salbutamol', ruleVersion: 'wada-2026', asOf: '2026-12-15' } } } };
  const result = assessLiveSubstances(served, { catalog: withoutNextEditions() });
  assert.equal(result.lastValidDate, '2026-12-31');
  assert.match(result.warnings[0], /wada-2026 expires after 2026-12-31 \(16 day\(s\) left\)/);
});

test('the warning window is inclusive of its last day', async t => {
  const payload = await servedSubstances(t, '2027-12-01T12:00:00Z');
  assert.match(assessLiveSubstances(payload).warnings[0] || '', /\(30 day\(s\) left\)/);
  assert.deepEqual(assessLiveSubstances(payload, { warnDays: 29 }).warnings, []);
});

test('live check fails after the last checked year even though s5ThresholdRule is still served', async t => {
  const payload = await servedSubstances(t, '2028-01-01T12:00:00Z');
  assert.equal(payload.substances.salbutamol.s5ThresholdRule, true);
  const result = assessLiveSubstances(payload);
  assert.ok(result.errors.some(e => /salbutamol evidence invalid/.test(e)));
  assert.ok(result.errors.some(e => /No served drug decision has valid evidence/.test(e)));
});

test('live check fails when served evidence is past its local deadline or data is missing', () => {
  const served = { substances: { salbutamol: { s5ThresholdRule: true, evidence: { valid: true, evidenceId: 'drug:salbutamol', ruleVersion: 'wada-2026', asOf: '2027-01-02' } } } };
  assert.ok(assessLiveSubstances(served).errors.some(e => /expired after 2026-12-31/.test(e)));
  assert.deepEqual(assessLiveSubstances({}).errors, ['Substance data not served']);
  assert.ok(assessLiveSubstances({ substances: { other: {} } }).errors.includes('Current S5 data not served'));
});
