import type { clipEdges } from "./clipEdges";
import type { visiblePart } from "./visiblePart";

/**
 * In the browser: the visible text of the label, one character at a time (B-165). A character counts when its parent
 * is visible and no ancestor cuts it (part gives the uncut size). A cut that crosses a letter gives null; a cut that
 * crosses a space does not count.
 */
export function shownText(label: Element, part: typeof visiblePart, edges: typeof clipEdges) {
  const nodes = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
  const range = new Range();
  let text = "";
  for (let node = nodes.nextNode() as Text | null; node; node = nodes.nextNode() as Text | null) {
    // A display: contents box has no box of its own, so the opacity check uses the nearest ancestor with a box.
    let boxed = node.parentElement;
    while (boxed && getComputedStyle(boxed).display === "contents") boxed = boxed.parentElement;
    const hidden = !node.parentElement || getComputedStyle(node.parentElement).visibility !== "visible";
    if (hidden || !boxed?.checkVisibility({ opacityProperty: true })) continue;
    for (let index = 0; index < node.length; index++) {
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      const box = range.getBoundingClientRect();
      const uncut = part(box, node.parentElement, edges);
      if (!box.width || !box.height || !uncut.width || !uncut.height) continue;
      const crossed = uncut.width < box.width - 1 || uncut.height < box.height - 1;
      if (crossed && /\S/.test(node.data[index])) return null;
      text += node.data[index];
    }
  }
  return text.trim();
}
