/** The path of the API from its segments. "." and ".." would change the path, so they give null. */
export function apiPath(...segments: string[]) {
  if (segments.some((part) => part === "." || part === "..")) return null;
  return `/${segments.map(encodeURIComponent).join("/")}`;
}

/** A change must come from a page of the web app itself (a CSRF guard), as Next.js does for a server action. */
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return origin !== null && host !== null && URL.canParse(origin) && new URL(origin).host === host;
}
