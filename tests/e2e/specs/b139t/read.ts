import type { Locator } from "@playwright/test";

import { postsOf } from "./kit";

/** For each post in the sequence of the page: its group heading, network, lang, text and the care need span. */
export const readPosts = (kit: Locator) =>
  postsOf(kit).evaluateAll((items) =>
    items.map((item) => {
      const text = item.querySelector(".share-kit-text")!;
      const spans = text.querySelectorAll("[lang]");
      return {
        group: item.closest("section")?.querySelector("h4")?.textContent,
        network: item.querySelector("h5")?.textContent,
        lang: text.getAttribute("lang"),
        text: text.textContent,
        langs: spans.length,
        care: [spans[0]?.getAttribute("lang"), spans[0]?.textContent],
      };
    }),
  );
