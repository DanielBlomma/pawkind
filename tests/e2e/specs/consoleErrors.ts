import { expect, test as base, type Page } from "@playwright/test";

/** Chromium logs this text, at line 0 and column 0, for a 404 document. */
const native404 = "Failed to load resource: the server responded with a status of 404 (Not Found)";

/**
 * The console errors and page errors of the page. Call the result at the end of the test.
 * With document404, each main-frame 404 document removes one native 404 message with its URL. All else stays.
 */
export function consoleErrors(page: Page, document404 = false) {
  const logged: { text: string; url: string; exact404?: boolean }[] = [];
  const documents: string[] = [];
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const { url, lineNumber, columnNumber } = message.location();
    const exact404 = message.text() === native404 && lineNumber === 0 && columnNumber === 0;
    logged.push({ text: message.text(), url, exact404 });
  });
  page.on("pageerror", (error) => logged.push({ text: error.message, url: "" }));
  page.on("response", (response) => {
    const request = response.request();
    const main = request.isNavigationRequest() && request.frame() === page.mainFrame();
    if (document404 && main && response.status() === 404) documents.push(response.url());
  });
  return () => {
    const left = [...documents];
    const rest = logged.filter(({ url, exact404 }) => {
      const index = exact404 ? left.indexOf(url) : -1;
      if (index >= 0) left.splice(index, 1);
      return index < 0;
    });
    return rest.map(({ text, url }) => `${text} ${url}`.trim());
  };
}

/** Each test fails on a console error or a page error. A "not found" test sets document404. */
export const test = base.extend<{ document404: boolean; errors: () => string[] }>({
  document404: [false, { option: true }],
  errors: [async ({ page, document404 }, use) => {
    const errors = consoleErrors(page, document404);
    await use(errors);
    expect(errors()).toEqual([]);
  }, { auto: true }],
});
