import { afterEach, describe, expect, it, vi } from "vitest";
import changes from "../../../backend/data/wada-2027-changes.json";
import { DRUG_RULE_YEARS, assessDrugProduct, matchDrugIngredient } from "./drugAssessment.js";
import { ruleSetFor } from "./drugRuleSets.js";

const LAST_2026 = "2026-12-31";
const FIRST_2027 = "2027-01-01";
const ROUTES = [null, "oral", "injection", "intravenous", "non-intravenous-injection", "inhaled", "topical", "dermal", "ophthalmic", "rectal", "vaginal"];
const verdict = (name, options) => {
  const result = assessDrugProduct({ ingredientNames: [name], conflictingFields: [] }, options);
  return result.ingredients[0].assessment.verdict;
};

describe("WADA rule year selection", () => {
  afterEach(() => { vi.useRealTimers(); });

  it("judges by the 2027 rules when no date is given, and still honours an earlier date of use", () => {
    vi.setSystemTime(new Date("2026-12-25T12:00:00+08:00"));
    const product = { ingredientNames: ["SELADELPAR"], conflictingFields: [] };
    expect(assessDrugProduct(product)).toMatchObject({ ruleYear: "2027", verdict: "restricted" });
    expect(assessDrugProduct(product, { date: LAST_2026 })).toMatchObject({ ruleYear: "2026", verdict: "unresolved" });
  });

  // Opening on 2027 early is only safe while no 2026 prohibition is looser there.
  it("never turns a 2026 restriction into a permission", () => {
    const restricted = ["prohibited", "needs-tue", "in-competition"];
    const loosened = Object.keys(ruleSetFor(LAST_2026).rules).flatMap((name) => ROUTES.flatMap((route) => [true, false].filter((inCompetition) => {
      const context = { route, inCompetition, sport: "其他運動", sex: "male", s5Concomitant: "none" };
      return restricted.includes(verdict(name, { ...context, date: LAST_2026 })) && !restricted.includes(verdict(name, { ...context, date: FIRST_2027 }));
    }).map((inCompetition) => `${name}/${route}/${inCompetition}`)));
    expect(loosened).toEqual([]);
  });

  it("switches at the Taiwan calendar boundary and refuses unchecked years", () => {
    expect(DRUG_RULE_YEARS.map(({ year }) => year)).toEqual(["2026", "2027"]);
    expect(ruleSetFor(LAST_2026).year).toBe("2026");
    expect(ruleSetFor(FIRST_2027).year).toBe("2027");
    for (const date of ["2025-12-31", "2028-01-01", "2027-02-30", "", null]) expect(ruleSetFor(date)).toBeNull();
  });

  it("reports the applied year and discloses the carried-forward evidence", () => {
    const product = { ingredientNames: ["TRAMADOL"], conflictingFields: [] };
    const before = assessDrugProduct(product, { route: "oral", date: LAST_2026 });
    const after = assessDrugProduct(product, { route: "oral", date: FIRST_2027 });
    expect([before.ruleYear, after.ruleYear]).toEqual(["2026", "2027"]);
    expect([before.verdict, after.verdict]).toEqual(["restricted", "restricted"]);
    expect(before.notices).not.toContain(changes.carryForward.notice);
    expect(after.notices).toContain(changes.carryForward.notice);
    expect(assessDrugProduct(product, { date: "2028-01-01" })).toMatchObject({ verdict: "outdated-rules", ruleYear: null });
  });

  it.each(["codeine", "hydrocodone"])("%s leaves the monitoring programme without becoming prohibited", (name) => {
    expect(ruleSetFor(LAST_2026).rules[name].prohibition).toBe("monitored");
    expect(ruleSetFor(FIRST_2027).rules[name].prohibition).toBe("not-prohibited");
    expect(ruleSetFor(FIRST_2027).rules[name].note).toContain("2027 年起不再列入監控計畫");
  });

  it("keeps dihydrocodeine and tapentadol monitored in both years", () => {
    for (const date of [LAST_2026, FIRST_2027]) {
      for (const name of ["dihydrocodeine", "tapentadol", "semaglutide", "tirzepatide", "caffeine"]) {
        expect(ruleSetFor(date).rules[name].prohibition, `${name} ${date}`).toBe("monitored");
      }
    }
  });

  it("adds newly named substances only from 2027 and never from a similar name", () => {
    for (const name of ["SELADELPAR", "SLU-PP-332", "SLU-PP-915"]) {
      expect(verdict(name, { date: LAST_2026, inCompetition: false })).toBe("unknown");
      expect(verdict(name, { date: FIRST_2027, inCompetition: false })).toBe("needs-tue");
      expect(matchDrugIngredient(name, { date: FIRST_2027 }).rule.wadaCode).toBe("S4.4.1");
    }
    expect(matchDrugIngredient("SELADELPAR UNKNOWN EXTRACT", { date: FIRST_2027 })).toBeNull();
    for (const [name, code] of [["IMLUNESTRANT TOSYLATE", "S4.2"], ["EPLERENONE", "S5"], ["FINERENONE", "S5"]]) {
      const { rule } = matchDrugIngredient(name, { date: FIRST_2027 });
      expect(rule.wadaCode).toBe(code);
      expect(rule.evidence.url).toBe(changes.sources.list.url);
      for (const date of [LAST_2026, FIRST_2027]) expect(verdict(name, { route: "oral", date })).toBe("needs-tue");
    }
  });

  it("allows only the licensed vaginal route change for glucocorticoids", () => {
    for (const name of ["PREDNISOLONE", "HYDROCORTISONE", "FLUCLORONIDE"]) {
      expect(verdict(name, { route: "vaginal", date: LAST_2026 })).toBe("unknown");
      expect(verdict(name, { route: "vaginal", date: FIRST_2027 })).toBe("conditions-required");
      for (const route of ["oral", "rectal", "intravenous"]) expect(verdict(name, { route, date: FIRST_2027 })).toBe("needs-tue");
    }
    expect(verdict("MORPHINE", { route: "vaginal", date: FIRST_2027 })).toBe(verdict("MORPHINE", { route: "vaginal", date: LAST_2026 }));
  });

  it("changes no other verdict for any recorded ingredient, route or timing", () => {
    const { rules } = ruleSetFor(LAST_2026);
    const recorded = new Set([...Object.keys(changes.substances), ...Object.keys(changes.ingredientAdditions), ...Object.keys(changes.ingredientOverrides)]);
    const differences = [];
    for (const name of Object.keys(rules)) {
      for (const route of ROUTES) {
        for (const inCompetition of [true, false]) {
          const options = { route, inCompetition, sex: "male", sport: "其他運動", s5Concomitant: "none" };
          if (verdict(name, { ...options, date: LAST_2026 }) !== verdict(name, { ...options, date: FIRST_2027 })) differences.push(`${name}|${route}`);
        }
      }
    }
    const unexpected = differences.filter((item) => {
      const [name, route] = item.split("|");
      return !(recorded.has(name) || (route === "vaginal" && rules[name].wadaCode === "S9"));
    });
    expect(unexpected).toEqual([]);
    expect([...new Set(differences.map((item) => item.split("|")[0]).filter((name) => rules[name].wadaCode !== "S9"))].sort()).toEqual(["codeine", "hydrocodone"]);
  });
});
