import type { Page } from "@playwright/test";

/** A part of Discover: the element where it starts, and the element where the next part starts (else its own end). */
type Edges = [start: string, end?: string];
export type Part = { name: string; art: Edges; app: Edges };

/** The parts of Discover below the header, in the artifact snapshot and in the app (B-96 criteria 1 and 2). */
export const parts: Part[] = [
  { name: "hero", art: ['section[data-dc-tpl="5"]', 'div[data-dc-tpl="37"]'], app: [".discover-hero", ".hero-bar"] },
  { name: "counts bar", art: ['div[data-dc-tpl="37"]'], app: [".hero-bar"] },
  { name: "story chapters", art: ["#story"], app: ["#story"] },
  { name: "campaign list chapter", art: ["#discover"], app: ["#campaigns"] },
  { name: "map chapter", art: ["#map"], app: ["#map"] },
  { name: "how it works", art: ["#how"], app: ["#how"] },
  { name: "shelter and sponsor cards", art: ["#shelters"], app: [".discover-join"] },
  { name: "closing part", art: ['footer[data-dc-tpl="263"]', 'div[data-dc-tpl="267"]'], app: [".discover-closing", ".shell-footer-bar"] },
];

/** The box of a part in page pixels, below the header and with the full width of the page. */
export function partBox(page: Page, [start, end]: Edges) {
  return page.evaluate(
    ([start, end]) => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const header = document.querySelector("header")!.getBoundingClientRect().bottom;
      const top = Math.max(box(start).top, header);
      const bottom = end ? box(end).top : box(start).bottom;
      const y = Math.round(top + window.scrollY);
      return { x: 0, y, width: document.documentElement.clientWidth, height: Math.round(bottom + window.scrollY) - y };
    },
    [start, end ?? ""] as const,
  );
}
