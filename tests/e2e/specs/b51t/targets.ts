/**
 * In the browser: each primary target that is smaller than 44x44 CSS px. A primary target is a button, a field, a
 * select, the label of a radio or a checkbox, a link of the header or the footer, and a link that is alone in its
 * block (not a link inside a sentence). A part that is visually hidden (1 px or less, or above the page) is not shown,
 * but a header or footer link always counts (B-98).
 */
export function smallTargets() {
  const targets = new Set<Element>();
  for (const element of document.body.querySelectorAll("button, .pk-button, input, select, textarea, a")) {
    const input = element instanceof HTMLInputElement ? element : null;
    if (input?.type === "radio" || input?.type === "checkbox") {
      for (const label of input.labels ?? []) targets.add(label);
      continue;
    }
    const alone = element.parentElement?.textContent?.trim() === element.textContent?.trim();
    if (element.tagName !== "A" || element.closest("header, footer") || alone) targets.add(element);
  }
  return [...targets]
    .map((element) => ({ element, box: element.getBoundingClientRect() }))
    .filter(({ element, box }) => element.closest("header, footer") || (box.width > 1 && box.height > 1 && box.bottom + scrollY > 0))
    .filter(({ box }) => box.width < 44 - 0.01 || box.height < 44 - 0.01)
    .map(({ element, box }) => `${Math.round(box.width)}x${Math.round(box.height)} ${element.outerHTML.slice(0, 80)}`);
}
