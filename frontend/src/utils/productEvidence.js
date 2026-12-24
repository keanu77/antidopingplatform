import { matchDrugIngredient } from "./drugAssessment.js";
import { ruleSetFor } from "./drugRuleSets.js";
import { rulesDate } from "../../../shared/content-date.mjs";

// Food registration and NHI reimbursement contain no athlete batch clearance.
// This helper deliberately has no "permitted" or "safe" product outcome.
export function reviewProductEvidence(product, date = rulesDate()) {
  const rulesCurrent = ruleSetFor(date) !== null;
  const names = product.ingredientNames || [];
  const flags = rulesCurrent ? names.flatMap((name) => {
    const matched = matchDrugIngredient(name, { date });
    return matched && matched.rule.wadaCode !== "none" ? [{ name, code: matched.rule.wadaCode, key: matched.key }] : [];
  }) : [];
  return {
    status: "unverified", rulesCurrent, flags,
    label: flags.length ? "成分名稱對應到禁用清單，需專業確認" : "尚不能判定運動員可用",
    compositionLabel: product.compositionScope === "health-effect-components" ? "保健功效相關成分（不是完整配方）"
      : product.compositionScope === "source-declared" ? "來源登錄成分（須核對實際包裝）" : "來源未提供完整處方成分",
    batchLabel: "此資料沒有產品批號的運動禁藥檢測證明",
  };
}
