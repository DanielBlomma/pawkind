/**
 * In the browser: each dt and dd of each source group, read directly. For each text node: lang is the nearest lang of
 * its parent; seen is the #3382 rules on a DOM Range of the text (at least 1 x 1 px, no cut by a parent that clips,
 * checkVisibility of the parent). attr: the own lang of the dt or dd.
 */
export function sourceGroups() {
  const seen = (text: Text, parent: Element) => {
    const range = document.createRange();
    range.selectNodeContents(text);
    const box = range.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return false;
    for (let clipper: Element | null = parent; clipper; clipper = clipper.parentElement) {
      if (getComputedStyle(clipper).overflow === "visible") continue;
      const clip = clipper.getBoundingClientRect();
      const out = box.left < clip.left - 0.5 || box.right > clip.right + 0.5;
      if (out || box.top < clip.top - 0.5 || box.bottom > clip.bottom + 0.5) return false;
    }
    return parent.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const read = (item: Element) => {
    const langs = new Set<string | null | undefined>();
    let shown = true;
    const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!node.textContent?.trim() || !parent) continue;
      langs.add(parent.closest("[lang]")?.getAttribute("lang"));
      shown = shown && seen(node as Text, parent);
    }
    const lang = [...langs].join(",");
    return { tag: item.tagName, text: item.textContent, lang, attr: item.getAttribute("lang"), seen: shown && langs.size > 0 };
  };
  const groups = [...document.querySelectorAll(".draft-sources")];
  const all = groups.map((group) => ({ id: group.id, items: [...group.querySelectorAll("dt, dd")].map(read) }));
  return { html: document.documentElement.lang, groups: all };
}
