import type { Locale } from "../not-found/messages";

// plan-b162: the bare /api and its edge cases. The final address keeps the query; a slash at the end goes away.
export const cases: { path: string; url: string; locale: Locale; pictures?: string[] }[] = [
  { path: "/api", url: "/api", locale: "en", pictures: ["k1", "k2"] },
  { path: "/api/", url: "/api", locale: "en" },
  { path: "/api?x=1", url: "/api?x=1", locale: "en" },
  { path: "/api/?x=1", url: "/api?x=1", locale: "en" },
  { path: "/api/unknown", url: "/api/unknown", locale: "en" },
  { path: "/api/unknown/deep", url: "/api/unknown/deep", locale: "en" },
  { path: "/en/api", url: "/en/api", locale: "en" },
  { path: "/ms/api", url: "/ms/api", locale: "ms" },
  { path: "/ms/xx", url: "/ms/xx", locale: "ms", pictures: ["k3"] },
];
