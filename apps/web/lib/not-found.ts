/**
 * The proxy sets this request header (value "1") on the path of an unknown campaign. Then a rewrite in next.config.ts
 * sends the request to app/not-found.tsx, which shows the campaign text. notFound() in the render of Next.js 16.5 gives
 * server HTML without lang and without text, so the pages cannot use it.
 */
export const campaignNotFoundHeader = "x-pawkind-campaign-not-found";

/** The proxy sets this request header (value "1") on the page path of a shelter with no public page (B-75). */
export const shelterNotFoundHeader = "x-pawkind-shelter-not-found";
