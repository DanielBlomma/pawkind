// Each unknown address, the address after the redirects, and the language of the page.
export const cases = [
  { path: "/en/xx", url: "/en/xx", locale: "en" },
  { path: "/ms/xx", url: "/ms/xx", locale: "ms" },
  { path: "/ms/help/xx", url: "/ms/help/xx", locale: "ms" },
  // No locale or an unknown locale: the proxy redirects to the default locale.
  { path: "/xx", url: "/en/xx", locale: "en" },
  { path: "/zz/foo", url: "/en/zz/foo", locale: "en" },
  // A locale with uppercase letters: the proxy redirects to the locale in lowercase.
  { path: "/EN/xx", url: "/en/xx", locale: "en" },
  { path: "/MS/xx", url: "/ms/xx", locale: "ms" },
  // A path with a dot and no locale segment does not go through the proxy, so the page uses the default locale.
  { path: "/xx/a.b", url: "/xx/a.b", locale: "en" },
  // A locale path with a dot goes through the proxy, so the page uses the locale of the path (B-45).
  { path: "/ms/a.b", url: "/ms/a.b", locale: "ms" },
  { path: "/en/a.b", url: "/en/a.b", locale: "en" },
  { path: "/unknown.txt", url: "/unknown.txt", locale: "en" },
  { path: "/unknown.txt/help", url: "/unknown.txt/help", locale: "en" },
  { path: "/api", url: "/api", locale: "en" },
  // The tester's edge cases (plan-b41 T2): a different unknown locale, mixed case, deep paths, a slash and a query.
  { path: "/fr/xx", url: "/en/fr/xx", locale: "en" },
  { path: "/Ms/xx", url: "/ms/xx", locale: "ms" },
  { path: "/ms/a/b/c", url: "/ms/a/b/c", locale: "ms" },
  { path: "/en/a/b/c", url: "/en/a/b/c", locale: "en" },
  { path: "/ms/settings/xx", url: "/ms/settings/xx", locale: "ms" },
  { path: "/ms/xx/", url: "/ms/xx", locale: "ms" },
  { path: "/ms/xx?a=1", url: "/ms/xx", locale: "ms" },
] as const;
