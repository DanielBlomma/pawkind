import type { Request } from "@playwright/test";

/** Next.js can load the page of a link in the background at each time. This is not a request of the editor. */
export function isPrefetch(request: Request, origin: string) {
  const headers = request.headers();
  const inBackground = headers.rsc === "1" && headers["next-router-prefetch"] === "1";
  return request.method() === "GET" && new URL(request.url()).origin === origin && inBackground;
}
