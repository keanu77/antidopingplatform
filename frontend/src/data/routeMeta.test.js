import { describe, it, expect } from "vitest";
import { SITE_URL, routesMeta, pageHref, canonicalUrl } from "./routeMeta.js";

describe("Cloudflare Pages directory URLs", () => {
  it.each([
    ["/", "/"], ["/cases/1", "/cases/1/"], ["/cases/1/", "/cases/1/"],
    ["/tue?tab=tools", "/tue/?tab=tools"],
    ["/tue/?tab=tools#form", "/tue/?tab=tools#form"],
    ["/sources#rule-transition", "/sources/#rule-transition"],
    ["/sources?id=drug%3Aexample#ref", "/sources/?id=drug%3Aexample#ref"],
    ["/learning?next=/quiz#start", "/learning/?next=/quiz#start"],
  ])("preserves navigation state on %s", (input, expected) => {
    expect(pageHref(input)).toBe(expected);
    expect(pageHref(expected)).toBe(expected);
    expect(canonicalUrl(input)).toBe(SITE_URL + expected.split(/[?#]/)[0]);
  });
  it.each(["#content", "?tab=basic", "/api/tue/check", "/logo.svg", "/drug-data/manifest.json",
    "https://example.org/tue", "//example.org/quiz", "mailto:contact@example.org"])("leaves non-page links alone: %s", (href) => {
    expect(pageHref(href)).toBe(href);
  });
  it("covers all registered pages without changing the route registry", () => {
    for (const { path } of routesMeta) {
      expect(pageHref(path)).toBe(path === "/" ? "/" : path + "/");
    }
  });
});
