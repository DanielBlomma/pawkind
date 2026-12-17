import type { Page } from "@playwright/test";

/** The words in main that are wider than their element (#2248). */
export const broken = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = [];
    const probe = document.createElement("span");
    Object.assign(probe.style, { whiteSpace: "nowrap", position: "absolute" });
    document.body.append(probe);
    for (const element of document.querySelectorAll("main :is(h1, h2, label, dt, dd, li, button, a)")) {
      probe.style.font = getComputedStyle(element).font;
      for (const word of (element.textContent ?? "").split(/\s+/).filter(Boolean)) {
        probe.textContent = word;
        if (probe.getBoundingClientRect().width > element.getBoundingClientRect().width + 0.5) found.push(word);
      }
    }
    probe.remove();
    return found;
  });
