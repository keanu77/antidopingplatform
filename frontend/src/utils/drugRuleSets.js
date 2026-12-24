import baseData from "../../../backend/data/substances.json";
import extension from "../../../backend/data/drug-ingredient-rules.json";
import evidenceRules from "../../../backend/data/drug-evidence-rules.json";
import sourceAliases from "../../../backend/data/drug-source-aliases.json";
import federationRules from "../../../backend/data/drug-federation-rules.json";
import { SUPPORTED_RULE_YEARS, changes2027, isCalendarDate, substancesForYear } from "../../../shared/wada-rule-years.mjs";
import { normalizeDrugText } from "./drugCatalog.js";
import { steroidRoutes, imidazolineRoutes, ophthalmicCarbonicRoutes, plasmaExpanderRoutes, epinephrineRoutes, noradrenalineRoutes } from "./drugRouteRules.js";

// Ingredient rules for every WADA list year checked by the platform. The 2026
// files are the baseline; a later year is that baseline plus its recorded changes.
export const DRUG_RULE_FINGERPRINT_INPUT = JSON.stringify({ baseData, extension, evidenceRules, sourceAliases, federationRules, changes2027 });

if (evidenceRules.listVersion !== extension.listVersion || baseData._meta.listVersion !== extension.listVersion
  || changes2027.baseListVersion !== extension.listVersion || evidenceRules.effectiveFrom !== extension.effectiveFrom
  || evidenceRules.effectiveThrough !== extension.effectiveThrough) throw new Error("Drug rule years do not agree");

function addEvidenceRules(rules) {
  for (const group of evidenceRules.groups) {
    const source = evidenceRules.sources[group.source];
    if (!source?.url || !group.pages) throw new Error("Missing drug rule evidence");
    // A medicine reference may establish only particular routes. Keep this
    // scope separate from a WADA prohibition with an explicit route exception.
    if (Object.hasOwn(group, "referenceRoutes") && (group.prohibition !== "not-prohibited" || !group.scopeNote
      || !Array.isArray(group.referenceRoutes) || !group.referenceRoutes.length
      || group.referenceRoutes.some((route) => !["oral", "dermal", "intravenous"].includes(route))
      || group.names.some((name) => federationRules.names.includes(name)))) throw new Error("Invalid route-limited medicine evidence");
    for (const name of group.names) {
      if (rules[name]) throw new Error(`Duplicate evidence rule: ${name}`);
      rules[name] = {
        displayName: name, prohibition: group.prohibition, wadaCode: group.wadaCode ?? null,
        tueEligible: ["in-competition", "in-and-out"].includes(group.prohibition),
        ...(group.sexRestriction ? { sexRestriction: group.sexRestriction } : {}),
        ...(group.referenceRoutes ? { referenceRoutes: group.referenceRoutes, scopeNote: group.scopeNote } : {}),
        ...(group.exactNameOnly ? { exactNameOnly: true } : {}),
        evidence: { ...source, pages: group.pages, clinicalReview: evidenceRules.clinicalReview,
          derivation: group.derivation ?? group.ingredientEvidence?.[name]?.derivation,
          identity: group.classificationEvidence?.[name] ?? group.ingredientEvidence?.[name] },
      };
    }
  }
}

function templateFields(template, glucocorticoidRoutes) {
  switch (template) {
    case "glucocorticoid": return { routes: glucocorticoidRoutes };
    case "imidazoline": return { routes: imidazolineRoutes, localImidazolineException: true };
    case "ophthalmic-carbonic": return { routes: ophthalmicCarbonicRoutes, s5OphthalmicException: true };
    case "intravenous-plasma-expander": return { routes: plasmaExpanderRoutes, s5IntravenousOnly: true };
    case "epinephrine": return { routes: epinephrineRoutes, epinephrineException: true };
    case "noradrenaline": return { routes: noradrenalineRoutes };
    case "beta-blocker": return {
      sportRestricted: baseData.substances.propranolol.sportRestricted,
      sportRestrictedOutOfComp: baseData.substances.propranolol.sportRestrictedOutOfComp,
    };
    default: return {};
  }
}

function addListRules(rules, list, glucocorticoidRoutes) {
  for (const group of extension.groups) {
    for (const name of group.names) {
      if (rules[name]) throw new Error(`Duplicate substance rule: ${name}`);
      rules[name] = {
        displayName: name, wadaCode: group.code, prohibition: group.timing,
        tueEligible: true, needsTUE: true, sourcePage: group.page,
        evidence: { title: `WADA ${list.listVersion}`, url: list.sourceUrl, pages: String(group.page), checkedAt: list.checkedAt, clinicalReview: "pending", ...group.source,
          derivation: group.derivation, identity: group.classificationEvidence?.[name] },
        ...templateFields(group.template, glucocorticoidRoutes),
        ...(group.exactNameOnly ? { exactNameOnly: true } : {}),
      };
    }
  }
}

function listedRule(name, { wadaCode, prohibition, page, derivation }, changes) {
  return { displayName: name, wadaCode, prohibition, tueEligible: true, needsTUE: true, sourcePage: page,
    evidence: { ...changes.sources.list, pages: String(page), checkedAt: changes.checkedAt, clinicalReview: changes.clinicalReview, derivation } };
}

// Every change names an ingredient explicitly, so a typo or a later edit to the
// baseline fails the build instead of silently leaving last year's decision.
function applyIngredientChanges(rules, changes) {
  for (const [name, change] of Object.entries(changes.ingredientAdditions)) {
    if (rules[name]) throw new Error(`Duplicate ${changes.listVersion} addition: ${name}`);
    rules[name] = listedRule(name, change, changes);
  }
  for (const [name, change] of Object.entries(changes.ingredientOverrides)) {
    if (!rules[name]) throw new Error(`Unknown ${changes.listVersion} override: ${name}`);
    rules[name] = listedRule(name, change, changes);
  }
  for (const name of Object.values(changes.monitoredIngredients).flat()) {
    if (rules[name]?.prohibition !== "monitored") throw new Error(`Unexpected ${changes.listVersion} monitored ingredient: ${name}`);
    rules[name] = { ...rules[name], evidence: { ...changes.sources.monitoring, pages: "1", checkedAt: changes.checkedAt, clinicalReview: changes.clinicalReview } };
  }
}

export const normalizeDrugIngredientName = (name) => normalizeDrugText(name).replace(/[()[\]]/g, " ").replace(/\s+/g, " ").trim();

function buildAliases(rules) {
  const aliases = new Map(Object.keys(rules).map((key) => [normalizeDrugIngredientName(key), key]));
  for (const [alias, key] of Object.entries(extension.aliases)) {
    if (!rules[key]) throw new Error(`Unknown ingredient alias target: ${key}`);
    aliases.set(normalizeDrugIngredientName(alias), key);
  }
  return aliases;
}

const literalAliases = extension.reviewedLiteralAliases ?? {};
if (Object.hasOwn(extension, "reviewedLiteralAliases")
  && (!extension.reviewedLiteralAliases || typeof extension.reviewedLiteralAliases !== "object" || Array.isArray(extension.reviewedLiteralAliases))) {
  throw new Error("Invalid reviewed literal identity");
}

function assertLiteralAliases(rules, aliases) {
  for (const [raw, record] of Object.entries(literalAliases)) {
    const prior = aliases.get(normalizeDrugIngredientName(raw));
    if (normalizeDrugText(raw) !== raw || !rules[record?.key] || (prior && prior !== record.key)
      || record.evidence?.type !== "reviewed-literal-name"
      || !/^https:\/\/www\.check-antidoping\.org\.tw\/inquiry_page\.php\?id=\d+&category=2$/.test(record.evidence?.url || "")
      || !/^[a-f0-9]{64}$/.test(record.evidence?.sourceSha256 || "")
      || !record.evidence?.identityBasis || !record.evidence?.referenceLicense) {
      throw new Error("Invalid reviewed literal identity");
    }
  }
}

function buildRuleSet(list, changes = null) {
  const rules = { ...substancesForYear(baseData.substances, list.listVersion) };
  addEvidenceRules(rules);
  addListRules(rules, list, changes ? { ...steroidRoutes, vaginal: changes.glucocorticoidVaginalRoute } : steroidRoutes);
  if (changes) applyIngredientChanges(rules, changes);
  const aliases = buildAliases(rules);
  assertLiteralAliases(rules, aliases);
  return { year: list.listVersion, effectiveFrom: list.effectiveFrom, effectiveThrough: list.effectiveThrough, checkedAt: list.checkedAt,
    sourceUrl: list.sourceUrl, notice: changes?.carryForward.notice ?? null, rules, aliases };
}

const RULE_SETS = [buildRuleSet(extension), buildRuleSet(changes2027, changes2027)];
if (RULE_SETS.map(({ year }) => year).join() !== SUPPORTED_RULE_YEARS.join()) throw new Error("Drug rule years do not agree");

// Newest set names every ingredient of the earlier years, so it also serves
// date-free lookups such as search badges and coverage reports.
export const LATEST_RULE_SET = RULE_SETS.at(-1);
export const DRUG_RULE_YEARS = RULE_SETS.map(({ year, effectiveFrom, effectiveThrough, checkedAt, sourceUrl }) => ({ year, effectiveFrom, effectiveThrough, checkedAt, sourceUrl }));
export const DRUG_RULE_COUNT = Object.keys(LATEST_RULE_SET.rules).length;
export const DRUG_SPORTS = baseData.substances.propranolol.sportRestricted;

export function ruleSetFor(date) {
  if (!isCalendarDate(date)) return null;
  return RULE_SETS.find(({ effectiveFrom, effectiveThrough }) => date >= effectiveFrom && date <= effectiveThrough) ?? null;
}

export { literalAliases, sourceAliases, federationRules };
export const saltSuffixes = [...extension.saltSuffixes].sort((a, b) => b.length - a.length);
