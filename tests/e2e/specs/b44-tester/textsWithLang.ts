import type { Page } from "@playwright/test";

/** Each text node and each text attribute in the body, with the lang of its closest element with a lang. */
export async function textsWithLang(page: Page) {
  return page.evaluate(() => {
    const result: { text: string; lang: string }[] = [];
    const langOf = (element: Element) => element.closest("[lang]")?.getAttribute("lang") ?? "";
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node.parentElement;
      const text = node.textContent?.trim() ?? "";
      // A hidden element is not on the page, for example the streamed copy of a Suspense part (<div hidden id="S:0">).
      if (element && text && !element.closest("script, style, template, [hidden]"))
        result.push({ text, lang: langOf(element) });
    }
    for (const element of document.body.querySelectorAll("[aria-label], [title], [alt], [placeholder]")) {
      for (const attribute of ["aria-label", "title", "alt", "placeholder"]) {
        const text = element.getAttribute(attribute)?.trim();
        if (text) result.push({ text, lang: langOf(element) });
      }
    }
    return result;
  });
}
