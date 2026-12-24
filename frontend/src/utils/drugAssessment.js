import { evaluateDrug, evaluateDrugConditions } from "./tueDecision.js";
import { rulesDate } from "../../../shared/content-date.mjs";
import { normalizeDrugText } from "./drugCatalog.js";
import { DRUG_RULE_YEARS, LATEST_RULE_SET, federationRules, literalAliases, normalizeDrugIngredientName, ruleSetFor, saltSuffixes, sourceAliases } from "./drugRuleSets.js";

export { DRUG_RULE_COUNT, DRUG_RULE_FINGERPRINT_INPUT, DRUG_RULE_YEARS, DRUG_SPORTS, normalizeDrugIngredientName } from "./drugRuleSets.js";

const SUPPORTED_YEARS = DRUG_RULE_YEARS.map(({ year }) => year).join("、");
const federationNames = new Set(federationRules.names);

function assessmentRoute(rule, route) {
  if (route === "dermal" && rule.routes?.topical && !rule.routes.dermal) return "topical";
  if (["intravenous", "non-intravenous-injection"].includes(route) && !rule.routes?.[route]) return "injection";
  if (route === "ophthalmic" && rule.routes?.topical && !rule.routes.ophthalmic) return "topical";
  return route;
}

function s5State(rule, route) {
  if (!rule.s5OphthalmicException && !rule.s5IntravenousOnly) return "prohibited";
  const status = rule.routes?.[assessmentRoute(rule, route)]?.status;
  return status === "needs-tue" ? "prohibited" : status === "permitted" ? "exception" : "unknown";
}

function evaluateIngredient(match, options) {
  const result = evaluateMatchedIngredient(match, options);
  const pending = federationRules.pendingReviews?.[match.key];
  if (pending && (!options.sport || options.sport.includes(pending.federation))
    && !["unknown", "prohibited", "needs-tue"].includes(result.verdict)) {
    return { verdict: "conditions-required", reasons: [pending.note, ...result.reasons] };
  }
  return result;
}

function evaluateMatchedIngredient(match, options) {
  if (match.rule.referenceRoutes) {
    if (!options.route) return { verdict: "conditions-required", reasons: ["此具名成分的來源只支持特定給藥途徑，請先確認實際用法。", match.rule.scopeNote] };
    if (!match.rule.referenceRoutes.includes(options.route)) return { verdict: "unknown", reasons: ["所選途徑超出此成分已查證的來源範圍；不能沿用其他途徑的判定。", match.rule.scopeNote] };
    return { verdict: "permitted", reasons: [match.rule.scopeNote] };
  }
  if (match.rule.sexRestriction === "male") {
    if (!["male", "female"].includes(options.sex)) return { verdict: "conditions-required", reasons: ["此項 S2 規則僅對男性禁用；請先由專業人員確認性別適用條件，不能因未提供資料就判定可用。"] };
    if (options.sex === "female") return { verdict: "permitted", reasons: ["此項 S2 的男性禁用條款不適用於女性；仍須逐一核對其他成分與使用方法。"] };
  }
  // Preserve the narrower S5 routes while existing rules still accept any injection.
  const route = assessmentRoute(match.rule, options.route);
  if (match.rule.epinephrineException && options.inCompetition === true) {
    if (options.epinephrineUse === "local-anesthetic" && route === "non-intravenous-injection") {
      return { verdict: "permitted", reasons: ["已確認為非靜脈、與局部麻醉藥共同進行局部麻醉，適用腎上腺素的 S6 例外；不從複方中含有 lidocaine 等成分推定此用途，其他成分仍須逐一核對。"] };
    }
    if (["oral", "rectal", "inhaled", "injection", "intravenous", "non-intravenous-injection"].includes(route) && options.epinephrineUse !== "systemic") {
      return { verdict: "conditions-required", reasons: ["請確認腎上腺素是否為全身用途，或由醫療人員確認與局部麻醉藥共同使用的例外；這個途徑選項本身不足以判定可用。本工具可判讀明確非靜脈的局部麻醉注射，其他情境需由專業人員進一步確認。"] };
    }
  }
  const evaluate = match.rule.evidenceId ? evaluateDrug : evaluateDrugConditions;
  const result = evaluate(match.rule, { ...options, route });
  if (match.rule.s5OphthalmicException && !route) result.reasons[0] = "S5 的此項例外只限眼部局部使用；請確認實際途徑，不能套用吸入或其他局部途徑例外。";
  if (match.rule.s5IntravenousOnly && !route) result.reasons[0] = "此項 S5 血漿增容劑限制取決於是否經靜脈使用；請先確認實際給藥途徑。";
  if (match.rule.epinephrineException && options.inCompetition === true && !route) result.reasons[0] = "腎上腺素賽內禁用，但局部給藥或與局部麻醉藥共同使用可能適用例外；請先確認實際途徑與用途。";
  if (match.rule.localImidazolineException && options.inCompetition === true && !route) result.reasons[0] = "賽內只有皮膚、鼻、眼、耳使用符合此項 S6 例外；請確認實際途徑。肺部吸入、口服／口腔黏膜及注射不屬例外。";
  if (route === "ophthalmic") result.reasons = result.reasons.map((reason) => reason.replace("ophthalmic", "眼部局部使用"));
  if (route === "intravenous") result.reasons = result.reasons.map((reason) => reason.replace("intravenous", "靜脈輸注／注射"));
  if (route === "non-intravenous-injection") result.reasons = result.reasons.map((reason) => reason.replace("non-intravenous-injection", "非靜脈注射"));
  if (!federationNames.has(match.key) || ["prohibited", "needs-tue"].includes(result.verdict)) return result;
  const reason = `CMAS 另有苯二氮平類／PDE5 抑制劑的賽事規則，期間為${federationRules.competitionWindow}請向賽事醫療主管確認；這不是 WADA P1 分類，也不推定一般 TUE 可豁免。`;
  if (!options.sport) return { verdict: "conditions-required", reasons: ["請先確認運動項目與所屬聯盟。", reason] };
  if (options.sport.includes("CMAS")) return {
    verdict: options.inCompetition === true && options.sport === "自由潛水（CMAS）" ? "prohibited" : "conditions-required",
    reasons: [reason, "一般 WADA 賽外時段仍可能落在 CMAS 的 72 小時賽內期間；本工具未計算賽事開始時間或體內殘留。"],
  };
  return result;
}

// Exact whole-name matching only. Do not use brand aliases or substring matching.
// E.g. methylprednisolone must never become prednisolone; pseudoephedrine != ephedrine.
export function matchDrugIngredient(name, { includeSourceAliases = true, date } = {}) {
  const { rules, aliases } = (date && ruleSetFor(date)) || LATEST_RULE_SET;
  const literal = normalizeDrugText(name);
  if (Object.hasOwn(literalAliases, literal)) {
    const { key, evidence: identityEvidence } = literalAliases[literal];
    return { key, rule: rules[key], match: literal, identityEvidence };
  }
  const stack = [];
  for (const char of String(name ?? "").normalize("NFKC")) {
    if (char === "(" || char === "[") stack.push(char);
    if ((char === ")" && stack.pop() !== "(") || (char === "]" && stack.pop() !== "[")) return null;
  }
  if (stack.length) return null;
  const original = normalizeDrugIngredientName(name);
  let candidate = original;
  const sourceAlias = includeSourceAliases && sourceAliases.aliases[candidate];
  if (sourceAlias) {
    if (!rules[sourceAlias.key]) throw new Error(`Unknown source alias target: ${sourceAlias.key}`);
    return { key: sourceAlias.key, rule: rules[sourceAlias.key], match: candidate, identityEvidence: sourceAlias.evidence };
  }
  for (let i = 0; i < 6; i++) {
    if (aliases.has(candidate)) {
      const key = aliases.get(candidate);
      // Polymer derivatives (e.g. dextran sulfate) are not ordinary salt forms
      // of the named plasma expander. Only its exact, curated names may match.
      if (rules[key].exactNameOnly && candidate !== original) return null;
      return { key, rule: rules[key], match: candidate };
    }
    const suffix = saltSuffixes.find((salt) => candidate.endsWith(` ${salt}`));
    if (!suffix) return null;
    candidate = candidate.slice(0, -(suffix.length + 1)).trim();
  }
  return null;
}

const LABELS = {
  restricted: "含禁用成分，需專業確認",
  conditional: "有使用條件，尚不能判定可用",
  unresolved: "成分判讀未完整，請查證",
  "no-listed-restriction": "已對應成分未見禁用限制",
  "outdated-rules": "超出規則適用年份，請重新查證",
};

export function assessDrugProduct(product, { route = null, sport = null, sex = null, epinephrineUse = null, inCompetition = true, s5Concomitant = "unknown", date = rulesDate() } = {}) {
  const ruleSet = ruleSetFor(date);
  const stale = !ruleSet;
  const names = product.ingredientNames ?? [];
  const matched = names.map((name) => ({ name, match: matchDrugIngredient(name, { date }) }));
  // An unconfirmed route exception must neither grant permission nor assert
  // confirmed use of a prohibited S5 substance. Preserve its unknown state.
  const s5States = matched.filter(({ match }) => match?.rule.wadaCode === "S5").map(({ match }) => s5State(match.rule, route));
  const containsS5 = s5States.includes("prohibited");
  const combinedS5 = containsS5 || s5Concomitant === "prohibited" ? "prohibited" : s5States.includes("unknown") ? "unknown" : s5Concomitant;
  const ingredients = matched.map(({ name, match }) => ({
    name, key: match?.key ?? null, wadaCode: match?.rule.wadaCode ?? null,
    sexRestriction: match?.rule.sexRestriction ?? null,
    epinephrineException: match?.rule.epinephrineException === true,
    evidence: match?.rule.evidence ?? null, identityEvidence: match?.identityEvidence ?? null,
    federationEvidence: federationNames.has(match?.key) ? federationRules.source : federationRules.pendingReviews?.[match?.key]?.source ?? null,
    assessment: stale ? { verdict: "unknown", reasons: [`日期不在平台已核對的 ${SUPPORTED_YEARS} 年規則適用範圍內；停止顯示此成分的允許或禁用判定。`] }
      : match ? evaluateIngredient(match, { route, sport, sex, epinephrineUse, inCompetition, s5Concomitant: combinedS5, asOf: date })
      : { verdict: "unknown", reasons: ["此成分尚無可靠對應規則；不能將未命中視為不禁用。"] },
  }));
  const unknownCount = ingredients.filter((item) => item.assessment.verdict === "unknown").length;
  const restricted = ingredients.some((item) => ["prohibited", "needs-tue"].includes(item.assessment.verdict));
  const conditional = ingredients.some((item) => ["conditions-required", "permitted-threshold", "in-competition"].includes(item.assessment.verdict));
  const incomplete = !names.length || unknownCount > 0 || Boolean(product.conflictingFields?.length);
  const verdict = stale ? "outdated-rules" : restricted ? "restricted" : conditional ? "conditional" : incomplete ? "unresolved" : "no-listed-restriction";
  return {
    verdict, label: LABELS[verdict], ingredients, unknownCount, incomplete, containsS5,
    ruleYear: ruleSet?.year ?? null,
    notices: [
      "本平台依藥品成分與所選條件提供判讀；查無資料或成分未明，不代表可用。",
      ...(stale ? [`目前只支援 ${SUPPORTED_YEARS} 年規則，本次結果不能用來判定其他年份的比賽用藥。`] : []),
      ...(ruleSet?.notice ? [ruleSet.notice] : []),
      ...(incomplete ? ["本品仍有未完成對照的成分或來源差異；下方已知成分的結果不能代表整個產品。"] : []),
      "靜脈使用另受 M2 規範：12 小時內輸注／注射總量超過 100 mL 原則禁用；醫院治療、外科手術或臨床診斷檢查等合法處置除外，輸入成分仍須另行確認。",
      "賽外用藥可能影響賽內檢體；劑量與清除期請洽醫師／藥師，TUE 依主管組織核准。",
    ],
  };
}
