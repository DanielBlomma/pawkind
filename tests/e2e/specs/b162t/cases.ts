import type { Locale } from "../not-found/messages";

// The fixed document titles, not read from the message files of the app.
const en = "Page not found – PawKind demo";
const ms = "Halaman tidak dijumpai – Demo PawKind";

// plan-b162: the bare /api and its edge cases. The final address keeps the query; a slash at the end goes away.
export const cases: { path: string; url: string; locale: Locale; title: string; pictures?: string[] }[] = [
  { path: "/api", url: "/api", locale: "en", title: en, pictures: ["k1", "k2"] },
  { path: "/api/", url: "/api", locale: "en", title: en },
  { path: "/api?x=1", url: "/api?x=1", locale: "en", title: en },
  { path: "/api/?x=1", url: "/api?x=1", locale: "en", title: en },
  { path: "/api/unknown", url: "/api/unknown", locale: "en", title: en },
  { path: "/api/unknown/deep", url: "/api/unknown/deep", locale: "en", title: en },
  { path: "/en/api", url: "/en/api", locale: "en", title: en },
  { path: "/ms/api", url: "/ms/api", locale: "ms", title: ms },
  { path: "/ms/xx", url: "/ms/xx", locale: "ms", title: ms, pictures: ["k3"] },
];
