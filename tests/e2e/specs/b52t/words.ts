import type { Page } from "@playwright/test";

/** The words in the donation tables of main that the browser breaks over two lines, such as "Simulate-d". */
export const brokenWords = (page: Page) =>
  page.getByRole("main").locator("table td, table th").evaluateAll((cells) =>
    cells.flatMap((cell) => {
      const node = cell.firstChild!;
      let start = 0;
      return (node.textContent ?? "").split(" ").filter((word) => {
        const range = document.createRange();
        range.setStart(node, start);
        range.setEnd(node, (start += word.length + 1) - 1);
        return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
      });
    }),
  );
