import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";

/** B-66: the APIs of the run keep the uploaded photos here; the e2e reset (specs/donate/reset.ts) removes the folder. */
export const mediaDir = `${tmpdir()}/pawkind-e2e-${process.env.E2E_PORT_BASE ?? "11000"}-media`;

/**
 * B-33: all e2e requests come from 127.0.0.1, and many tests log in with the same demo emails. Thus the APIs multiply
 * each rate limit by 1000. The web app sends the browser address with a shared value that each run makes new; it is
 * never a value of staging. Playwright never reuses an API or a web server, so the four servers have the same value.
 * MEDIA_STORAGE and MEDIA_DIR: the local folder of the photos (B-66), the same for each API of the run.
 */
export const limits = { RATE_LIMIT_FACTOR: "1000", WEB_SERVER_PROOF: randomUUID(), MEDIA_STORAGE: "local", MEDIA_DIR: mediaDir };
