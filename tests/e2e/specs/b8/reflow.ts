import { expect, type Page } from "@playwright/test";

export const viewports = [
  { name: "320 CSS px", picture: "k5-320", width: 320, height: 640 },
  // 1280x720 at 200% zoom gives the same CSS width as 640x360 (memory #2177).
  { name: "200% zoom", picture: "k5-200", width: 640, height: 360 },
];

/** No horizontal scroll, no element outside the page and no heading word that breaks inside the word. */
export async function expectReflow(page: Page) {
  const result = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const outside: string[] = [];
    for (const element of document.body.querySelectorAll("*")) {
      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && (rect.left < -0.5 || rect.right > width + 0.5)) outside.push(element.outerHTML.slice(0, 80));
    }
    const broken: string[] = [];
    const probe = document.createElement("span");
    probe.style.whiteSpace = "nowrap";
    for (const heading of document.querySelectorAll("h1, h2")) {
      for (const word of (heading.textContent ?? "").split(/\s+/)) {
        probe.textContent = word;
        heading.append(probe);
        if (probe.getBoundingClientRect().width > heading.clientWidth + 0.5) broken.push(word);
        probe.remove();
      }
    }
    return { scroll: document.documentElement.scrollWidth - width, outside, broken };
  });
  expect(result).toEqual({ scroll: 0, outside: [], broken: [] });
}
