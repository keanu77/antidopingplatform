import registry from '../backend/data/content-registry.json' with { type: 'json' };
import { isCalendarDate, ruleYearFor, substanceForYear, substancesForYear } from './wada-rule-years.mjs';
import { CONTENT_TIME_ZONE, calendarDate, nextContentDateBoundary, rulesDate, rulesDateFor } from './content-date.mjs';
export { registry, CONTENT_TIME_ZONE, calendarDate, nextContentDateBoundary, rulesDate, rulesDateFor };

// A registry entry describes its first checked rule version. Later versions that
// were checked separately live in `editions` and never inherit silently.
export function evidenceEdition(evidenceId, ruleVersion, catalog = registry) {
  const entry = catalog.entries[evidenceId];
  if (!entry) return null;
  if (entry.ruleVersion === ruleVersion) return entry;
  const edition = Object.hasOwn(entry.editions ?? {}, ruleVersion) ? entry.editions[ruleVersion] : null;
  return edition ? { ...entry, ...edition, ruleVersion } : null;
}

// Rule version whose effective window contains the date; otherwise the most
// recent one that had already started, so the reader sees why it stopped.
export function resolveRuleVersion(evidenceId, asOf = rulesDate(), catalog = registry) {
  const entry = catalog.entries[evidenceId];
  if (!entry) return undefined;
  const candidates = [entry.ruleVersion, ...Object.keys(entry.editions ?? {})]
    .filter(id => isCalendarDate(catalog.versions[id]?.effectiveFrom) && catalog.versions[id].effectiveFrom <= asOf)
    .sort((a, b) => catalog.versions[a].effectiveFrom.localeCompare(catalog.versions[b].effectiveFrom));
  return candidates.find(id => asOf < catalog.versions[id].effectiveUntil) ?? candidates.at(-1) ?? entry.ruleVersion;
}

export function assessEvidence(evidenceId, ruleVersion, asOf = rulesDate(), catalog = registry) {
  const entry = evidenceEdition(evidenceId, ruleVersion, catalog);
  const version = catalog.versions[ruleVersion];
  let reason = null;
  if (!entry || !version) reason = '來源或規則版本不完整，無法作出確定判定。';
  else if (entry.verificationStatus !== 'source_checked' || !isCalendarDate(entry.verifiedAt)
    || !isCalendarDate(version.verifiedAt) || !entry.references?.length
    || entry.references.some(ref => !catalog.sources[ref.sourceId]?.url || !ref.locator)) reason = '此內容尚缺已核對的對應證據；待查不代表禁用或允許，請向運動禁藥管制組織確認。';
  else if (version.activationStatus !== 'active') reason = '這個規則版本尚未在平台啟用；官方公布不等於平台完成規則核對。';
  else if (!isCalendarDate(asOf) || !isCalendarDate(version.effectiveFrom) || !isCalendarDate(version.effectiveUntil)
    || version.effectiveFrom >= version.effectiveUntil
    || asOf < version.effectiveFrom || asOf >= version.effectiveUntil) reason = '規則有效期間不完整或目前日期不在有效期內，請查閱當年度官方規範。';
  else if (entry.verifiedAt > asOf || version.verifiedAt > asOf) reason = '核對日期晚於目前日期，紀錄無效，需重新核對官方來源後才能判定。';
  else if (!isCalendarDate(entry.nextReviewAt) || !isCalendarDate(version.nextReviewAt)
    || entry.nextReviewAt < entry.verifiedAt || version.nextReviewAt < version.verifiedAt
    || asOf > entry.nextReviewAt || asOf > version.nextReviewAt) reason = '複核日期不完整、無效或已逾期，需重新核對官方來源後才能判定。';
  return { valid: reason === null, reason, evidenceId: evidenceId || null, ruleVersion: ruleVersion || null, asOf, status: entry?.verificationStatus || 'missing' };
}

// Preserve legacy inventory shape without publishing answers that have not been checked.
export function publicQuiz(quiz, asOf = rulesDate()) {
  const evidence = assessEvidence(quiz.evidenceId, resolveRuleVersion(quiz.evidenceId, asOf), asOf);
  const { correctAnswer, explanation, ...inventory } = quiz;
  return evidence.valid
    ? { ...inventory, correctAnswer, explanation, evidence }
    : { ...inventory, correctAnswer: null, explanation: null, publicationStatus: 'pending_verification', evidence, learningUrl: '/quiz' };
}

const substanceKey = (evidenceId) => String(evidenceId ?? '').replace(/^drug:/, '');

export function publicSubstance(substance, asOf = rulesDate()) {
  const current = substanceForYear(substanceKey(substance.evidenceId), substance, ruleYearFor(asOf));
  const evidence = assessEvidence(current.evidenceId, current.ruleVersion, asOf);
  return evidence.valid ? { ...current, evidence } : {
    ...current, evidence, prohibition: 'unverified', needsTUE: null, tueEligible: null,
    routes: null, washout: null, categoryLabel: '資料待核對', note: evidence.reason,
  };
}

// Whole TUE dataset as served for a given rules date, including the rule year label.
export function publicSubstanceData(data, asOf = rulesDate()) {
  const year = ruleYearFor(asOf);
  const substances = substancesForYear(data.substances, year);
  return { ...data, _meta: { ...data._meta, listVersion: year ?? data._meta.listVersion },
    substances: Object.fromEntries(Object.entries(substances).map(([key, value]) => [key, publicSubstance(value, asOf)])) };
}
