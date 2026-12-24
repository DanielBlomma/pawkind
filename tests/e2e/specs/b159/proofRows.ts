/**
 * In the browser: each dt and dd of each source group of the draft editor, read directly. lang: the effective
 * language of each text node of the item (a span with a wrong lang shows). attr: the own lang attribute. seen: the
 * #3382 rules on the text itself (a DOM Range): a width and a height of at least 1 px, and no cut by the item or a
 * parent that clips.
 */
export function sourceGroups() {
  const seen = (item: Element) => {
    const range = document.createRange();
    range.selectNodeContents(item);
    const box = range.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return false;
    for (let clipper: Element | null = item; clipper; clipper = clipper.parentElement) {
      if (getComputedStyle(clipper).overflow === "visible") continue;
      const clip = clipper.getBoundingClientRect();
      const out = box.left < clip.left - 0.5 || box.right > clip.right + 0.5;
      if (out || box.top < clip.top - 0.5 || box.bottom > clip.bottom + 0.5) return false;
    }
    return item.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const langOf = (item: Element) => {
    const langs = new Set<string | null | undefined>();
    const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.textContent?.trim()) langs.add(node.parentElement?.closest("[lang]")?.getAttribute("lang"));
    }
    return [...langs].join(",");
  };
  const read = (item: Element) => ({
    tag: item.tagName,
    text: item.textContent,
    lang: langOf(item),
    attr: item.getAttribute("lang"),
    seen: seen(item),
  });
  const groups = [...document.querySelectorAll(".draft-sources")];
  const all = groups.map((group) => ({ id: group.id, items: [...group.querySelectorAll("dt, dd")].map(read) }));
  return { html: document.documentElement.lang, groups: all };
}
