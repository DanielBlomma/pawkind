// B-164: the seven unknown /api paths with the shape of a locale page (/api/help is /[locale]/help).
export const affected = [
  "/api/help",
  "/api/settings",
  "/api/shelters",
  "/api/sponsors",
  "/api/moderation",
  "/api/my-animals",
  "/api/shelters/login",
];

/**
 * An unknown campaign gives JSON, not the 404 page: B-143 added the route handler GET /api/campaigns/{id}. The share
 * images read it, and its status 404 tells them that the campaign is not published.
 */
export const unknownCampaigns = ["/api/campaigns/no-such-campaign", "/api/campaigns/no-such-campaign?ref=x"];

/** The fixed title of the English 404 page, not read from the message file. */
export const title = "Page not found – PawKind demo";

/** The edge cases. A redirect has its first status and Location; url is the final path and query. */
export const edges: { path: string; url: string; redirect?: [number, string] }[] = [
  { path: "/api/help/", url: "/api/help", redirect: [308, "/api/help"] },
  { path: "/api//help", url: "/api/help", redirect: [308, "/api/help"] },
  { path: "/API/help", url: "/en/API/help", redirect: [307, "/en/API/help"] },
  { path: "/Api/settings", url: "/en/Api/settings", redirect: [307, "/en/Api/settings"] },
  { path: "/api/help/a/b", url: "/api/help/a/b" },
  { path: "/api/shelters/login/deep", url: "/api/shelters/login/deep" },
  { path: "/api/help?x=1", url: "/api/help?x=1" },
  { path: "/api/HELP", url: "/api/HELP" },
  { path: "/api/en", url: "/api/en" },
  { path: "/api/xx", url: "/api/xx" },
  { path: "/api/events/x", url: "/api/events/x" },
  { path: "/api/eventsx", url: "/api/eventsx" },
  { path: "/api/shelters/x/place/y", url: "/api/shelters/x/place/y" },
  { path: "/api/campaigns/x/photos", url: "/api/campaigns/x/photos" },
];
