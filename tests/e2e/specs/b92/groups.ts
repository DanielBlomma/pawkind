import type { Page } from "@playwright/test";

declare global {
  interface Window {
    pkTextGroups: (e: Element) => Text[][];
    pkTexts: (e: Element) => string[];
  }
}

/**
 * Adds window.pkTextGroups: the text of a field as groups of adjacent text nodes under one parent, because React
 * can split one value into more nodes. A comment between two nodes does not end a group. Groups of only white space
 * are left out. window.pkTexts gives the text of each group.
 */
export function addTextGroups(page: Page) {
  return page.evaluate(() => {
    const hasText = (n: Text) => n.data.trim() !== "";
    const data = (n: Text) => n.data;
    window.pkTextGroups = (e) => {
      const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      const groups: Text[][] = [];
      let last: Node | null = null;
      while (walk.nextNode()) {
        const node = walk.currentNode as Text;
        let prev = node.previousSibling;
        while (prev?.nodeType === Node.COMMENT_NODE) prev = prev.previousSibling;
        if (last && prev === last) groups[groups.length - 1].push(node);
        else groups.push([node]);
        last = node;
      }
      const kept: Text[][] = [];
      for (const group of groups) if (group.some(hasText)) kept.push(group);
      return kept;
    };
    window.pkTexts = (e) => {
      const texts: string[] = [];
      for (const group of window.pkTextGroups(e)) texts.push(group.map(data).join(""));
      return texts;
    };
  });
}
