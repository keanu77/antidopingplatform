import changes2027 from '../backend/data/wada-2027-changes.json' with { type: 'json' };

// One entry per calendar year the platform has checked against the official list.
// Dates outside these windows have no rule year: callers must stop deciding.
const RULE_YEARS = [
  { year: '2026', ruleVersion: 'wada-2026', effectiveFrom: '2026-01-01', effectiveThrough: '2026-12-31', changes: null },
  { year: changes2027.listVersion, ruleVersion: changes2027.ruleVersion, effectiveFrom: changes2027.effectiveFrom,
    effectiveThrough: changes2027.effectiveThrough, changes: changes2027 },
];

export const SUPPORTED_RULE_YEARS = RULE_YEARS.map(({ year }) => year);
export { changes2027 };

export function isCalendarDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

export function ruleYearFor(date) {
  if (!isCalendarDate(date)) return null;
  return RULE_YEARS.find(({ effectiveFrom, effectiveThrough }) => date >= effectiveFrom && date <= effectiveThrough)?.year ?? null;
}

// For reference pages only: outside every checked year they still show the
// closest edition (with an expiry notice). Decisions must use ruleYearFor.
export function nearestRuleYear(date) {
  const started = RULE_YEARS.filter(({ effectiveFrom }) => isCalendarDate(date) && effectiveFrom <= date);
  return (started.at(-1) ?? RULE_YEARS[0]).year;
}

export function ruleYearWindow(year) {
  const { effectiveFrom, effectiveThrough } = RULE_YEARS.find(item => item.year === year);
  return { effectiveFrom, effectiveThrough };
}

function withVaginalRoute(substance, route) {
  return substance.wadaCode === 'S9' && substance.routes
    ? { ...substance, routes: { ...substance.routes, vaginal: { ...route } } } : substance;
}

// The stored record stays on its 2026 baseline; later years are derived copies.
export function substanceForYear(key, substance, year) {
  const target = RULE_YEARS.find(item => item.year === year);
  if (!target?.changes || substance.ruleVersion !== target.changes.baseRuleVersion) return substance;
  const patched = { ...substance, ...target.changes.substances[key], ruleVersion: target.ruleVersion };
  return withVaginalRoute(patched, target.changes.glucocorticoidVaginalRoute);
}

export function substancesForYear(substances, year) {
  const target = RULE_YEARS.find(item => item.year === year);
  if (target?.changes) {
    const unknown = Object.keys(target.changes.substances).filter(key => !Object.hasOwn(substances, key));
    if (unknown.length) throw new Error(`Unknown ${year} substance changes: ${unknown.join(', ')}`);
  }
  return Object.fromEntries(Object.entries(substances).map(([key, value]) => [key, substanceForYear(key, value, year)]));
}
