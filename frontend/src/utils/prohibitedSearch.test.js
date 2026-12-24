import { describe, it, expect } from "vitest";
import { filterProhibitedList } from "./prohibitedSearch.js";
import { prohibitedList } from "../data/prohibitedList.js";
import { listLabelGuideFor, prohibitedListFor } from "../data/prohibitedListYears.js";

describe("分類摘要搜尋", () => {
  it.each([
    ["Vilanterol", "S3"], ["維蘭特羅", "S3"], ["胰島素", "S4"],
    [" albuterol ", "S3"], ["　ＶＩＬＡＮＴＥＲＯＬ　", "S3"],
    ["S4.4.2", "S4"], ["支氣管擴張劑", "S3"], ["利他能", "S6"],
  ])("%s 可找到 %s", (query, code) => {
    expect(filterProhibitedList(query).map((item) => item.code)).toContain(code);
  });
  it("空白等同未搜尋；篩選條件仍有效", () => {
    expect(filterProhibitedList(" 　")).toHaveLength(14);
    expect(filterProhibitedList("vilanterol", "in-competition")).toHaveLength(0);
    expect(filterProhibitedList("", "in-competition").every((item) => item.timing === "in-competition")).toBe(true);
  });
  it("2027 年版可找到新增列名，2026 年版不提前顯示", () => {
    for (const [query, code] of [["seladelpar", "S4"], ["SLU-PP-332", "S4"], ["finerenone", "S5"], ["陰道", "S9"], ["HHC", "S8"]]) {
      expect(filterProhibitedList(query, "all", "2026")).toEqual([]);
      expect(filterProhibitedList(query, "all", "2027").map((item) => item.code)).toContain(code);
    }
  });
  it("年度版本只改有異動的分類，標籤說明對應當年 Code", () => {
    const changed = prohibitedListFor("2027").filter((item, i) => JSON.stringify(item) !== JSON.stringify(prohibitedList[i]));
    expect(changed.map((item) => item.id)).toEqual(["s0", "s4", "s5", "s8", "s9"]);
    expect(prohibitedListFor("2026")).toBe(prohibitedList);
    const label = (year, id) => listLabelGuideFor(year).find((item) => item.id === id);
    expect(label("2026", "abuse").body).toContain("3 個月");
    expect(label("2027", "abuse").body).toMatch(/首次禁賽 2 個月.*再次違規 4 個月/);
    expect(label("2027", "abuse").source).toBe("WADA Code 2027 第 10.2.3 條");
    expect(label("2027", "monitoring").body).toMatch(/codeine、hydrocodone 自 2027 年起移出監控/);
    expect(() => prohibitedListFor("2028")).toThrow();
  });
  it("未知藥物及未禁用藥物不憑空配對至禁用分類", () => {
    expect(filterProhibitedList("unknown-drug-123")).toEqual([]);
    expect(filterProhibitedList("glucagon")).toEqual([]);
  });
});
