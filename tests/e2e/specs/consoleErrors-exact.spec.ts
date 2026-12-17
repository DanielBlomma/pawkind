import { expect, test } from "@playwright/test";

import { consoleErrors } from "./consoleErrors";

// B-49: only the exact native 404 message passes, not an earlier error with similar text at the same URL.
const custom = "Custom status of 404 message";

test("an earlier error with similar text at the URL of a 404 document stays", async ({ page, baseURL }) => {
  const errors = consoleErrors(page, true);
  let visits = 0;
  await page.route("**/b49-probe/again", (route) => {
    visits += 1;
    // First HTTP 200 with the custom error, then HTTP 404 without a script.
    const body = visits === 1 ? `<h1>Page</h1><script>console.error("${custom}")</script>` : "<h1>Not found</h1>";
    return route.fulfill({ status: visits === 1 ? 200 : 404, contentType: "text/html", body });
  });
  await page.goto("/b49-probe/again");
  await page.goto("/b49-probe/again");
  expect(visits).toBe(2);
  await expect.poll(errors).toEqual([`${custom} ${baseURL}/b49-probe/again`]);
});
