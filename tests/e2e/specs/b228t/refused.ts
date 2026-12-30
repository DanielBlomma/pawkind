import { expect } from "@playwright/test";

import { downPort } from "../b20t/down";

/** The port of the API refuses the connection. */
export async function expectRefused() {
  const cause = await fetch(`http://127.0.0.1:${downPort}/health`).then(String, (error: TypeError) => error.cause);
  expect(cause).toMatchObject({ code: "ECONNREFUSED" });
}
