/**
 * B-33: all e2e requests come from 127.0.0.1, and many tests log in with the same demo emails. Thus the APIs multiply
 * each rate limit by 1000. The web app sends the browser address with the shared value; it is not a value of staging.
 */
export const limits = { RATE_LIMIT_FACTOR: "1000", WEB_SERVER_PROOF: "the-web-server-of-the-e2e-run" };
