import { describe, it, expect } from 'vitest';
import data from '../../../backend/data/substances.json';
import { evaluateDrug } from './tueDecision.js';
import { assessEvidence, publicSubstance, registry, resolveRuleVersion } from '../../../shared/content-evidence.mjs';

describe('來源與規則版本守門', () => {
  const drug = () => ({ ...data.substances.guanfacine });
  it('沒有可追溯來源時不宣告允許', () => {
    const missing = drug(); delete missing.evidenceId;
    expect(evaluateDrug(missing, { asOf: '2026-10-23' }).verdict).toBe('unknown');
  });
  it.each(['2025-12-31', '2027-01-01', '2027-06-01', 'bad-date'])('日期 %s 不可使用2026允許判定', (asOf) => {
    expect(evaluateDrug(drug(), { asOf }).verdict).toBe('unknown');
  });
  it.each(['2026-10-23', '2026-12-31'])('有效日期 %s 仍可判讀已核對規則', (asOf) => {
    expect(evaluateDrug(drug(), { asOf }).verdict).toBe('permitted');
  });
  it.each(['2026-01-01', '2026-10-22'])('核對日期之前的 %s 不可沿用尚未發生的核對結果', (asOf) => {
    expect(evaluateDrug(drug(), { asOf }).verdict).toBe('unknown');
  });
  it('2027版本只在登錄過該年度核對紀錄時，於生效日起適用', () => {
    const next = { ...drug(), ruleVersion: 'wada-2027' };
    expect(evaluateDrug(next, { asOf: '2026-12-31' }).verdict).toBe('unknown');
    expect(evaluateDrug(next, { asOf: '2027-01-01' }).verdict).toBe('permitted');
    expect(evaluateDrug(next, { asOf: '2028-01-01' }).verdict).toBe('unknown');
    const catalog = structuredClone(registry);
    delete catalog.entries['drug:guanfacine'].editions;
    expect(assessEvidence('drug:guanfacine', 'wada-2027', '2027-01-01', catalog).valid).toBe(false);
    expect(resolveRuleVersion('drug:guanfacine', '2027-01-01', catalog)).toBe('wada-2026');
  });
  it('對外資料依日期換版，未核對的藥物跨年後仍停止判定', () => {
    const release = (key, asOf) => publicSubstance(data.substances[key], asOf);
    expect(release('codeine', '2026-12-31').prohibition).toBe('monitored');
    expect(release('codeine', '2027-01-01')).toMatchObject({ prohibition: 'not-prohibited', ruleVersion: 'wada-2027' });
    expect(release('prednisolone', '2026-12-31').routes.vaginal).toBeUndefined();
    expect(release('prednisolone', '2027-01-01').routes.vaginal.status).toBe('conditions-required');
    const pending = Object.keys(data.substances).filter(key => registry.entries[`drug:${key}`].verificationStatus !== 'source_checked');
    expect(pending).toHaveLength(6);
    for (const key of pending) expect(release(key, '2027-01-01').prohibition).toBe('unverified');
    expect(release('codeine', '2028-01-01').prohibition).toBe('unverified');
  });
  it('未知來源與不相符版本不放行', () => {
    expect(evaluateDrug({ ...drug(), evidenceId: 'missing' }, { asOf: '2026-10-23' }).verdict).toBe('unknown');
    expect(evaluateDrug({ ...drug(), ruleVersion: null }, { asOf: '2026-10-23' }).verdict).toBe('unknown');
  });
});
