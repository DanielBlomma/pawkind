import { expect, type Page } from "@playwright/test";

export { before } from "./before";

/** In the browser: the attributes of each field as in before. missing: the ids of aria-describedby that do not exist. */
function readAll(elements: Element[]) {
  return elements.map((element) => {
    const attrs = [...element.attributes].filter(({ name }) => !["spellcheck", "lang", "value"].includes(name));
    const ids = (element.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean);
    const missing = ids.filter((id) => !document.getElementById(id)).join();
    const values = attrs.map(({ name, value }) => [name, value.replace(/_r_\w+?_/g, "ID")]);
    return { tag: element.tagName, ...Object.fromEntries(values), ...(missing ? { missing } : {}) };
  });
}

/** The text fields in main become the same as in before (after the load and the hydration). */
export async function expectFields(page: Page, expected: Record<string, string>[]) {
  const fields = page.locator("main input:not([type=radio],[type=file]), main textarea");
  await expect.poll(() => fields.evaluateAll(readAll)).toEqual(expected);
}
