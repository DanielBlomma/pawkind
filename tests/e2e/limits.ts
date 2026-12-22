import { randomUUID } from "node:crypto";

/**
 * B-33: all e2e requests come from 127.0.0.1, and many tests log in with the same demo emails. Thus the APIs multiply
 * each rate limit by 1000. The web app sends the browser address with a shared value that each run makes new; it is
 * never a value of staging. Playwright never reuses an API or a web server, so the four servers have the same value.
 */
export const limits = { RATE_LIMIT_FACTOR: "1000", WEB_SERVER_PROOF: randomUUID() };
