import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { routesMeta, SITE_NAME, routeKey, canonicalUrl } from "../data/routeMeta";
import { applyPageMeta } from "../utils/pageMeta";

export default function PageMetadata() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const path = routeKey(pathname);
    const known = routesMeta.find((route) => route.path === path);
    if (known) {
      applyPageMeta(known);
      return;
    }
    const isCase = /^\/cases\/[^/]+$/.test(path);
    if (isCase) {
      // Retain the server's case title and real 404 directives. On client
      // navigation, give the pending case its own URL even if the API fails.
      const current = document.head.querySelector('link[rel="canonical"]')?.href;
      if (current === canonicalUrl(path) || current === canonicalUrl("/404")) return;
    }
    applyPageMeta({
      path,
      title: `${isCase ? "案例詳情" : "頁面未找到"} | ${SITE_NAME}`,
      description: "查看教學案例、資料查核範圍與官方來源。",
      noindex: !isCase,
    });
  }, [pathname]);
  return null;
}
