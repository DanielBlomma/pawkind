import type { Page } from "@playwright/test";

/** The words in the donation tables of main that the browser breaks over two lines, such as "Simulate-d". */
export const brokenWords = (page: Page) => page.getByRole("main").locator("table td, table th").evaluateAll(broken);

/** In the browser: the words of each text node of the cells whose text range has more than one line. */
function broken(cells: Element[]) {
  const words: string[] = [];
  for (const cell of cells) {
    const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      let start = 0;
      for (const word of (node.textContent ?? "").split(" ")) {
        const range = document.createRange();
        range.setStart(node, start);
        range.setEnd(node, start + word.length);
        start += word.length + 1;
        const tops = new Set<number>();
        for (const rect of range.getClientRects()) tops.add(Math.round(rect.top));
        if (tops.size > 1) words.push(word);
      }
    }
  }
  return words;
}
