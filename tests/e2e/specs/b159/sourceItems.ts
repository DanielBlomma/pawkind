/**
 * In the browser: each row of the source facts, with the language of its label and value, and if the user sees both
 * (#3382: checkVisibility with opacity and visibility, a height of at least 1 px, and no cut by a parent).
 */
export function sourceRows() {
  const seen = (item: Element) => {
    const box = item.getBoundingClientRect();
    for (let parent = item.parentElement; parent; parent = parent.parentElement) {
      if (getComputedStyle(parent).overflow === "visible") continue;
      const clip = parent.getBoundingClientRect();
      if (box.left < clip.left - 0.5 || box.right > clip.right + 0.5 || box.top < clip.top - 0.5 || box.bottom > clip.bottom + 0.5) return false;
    }
    return item.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && box.height >= 1;
  };
  return [...document.querySelectorAll(".draft-sources dl > div")].map((row) => {
    const [label, value] = [row.querySelector("dt"), row.querySelector("dd")];
    const lang = (item: Element | null) => item?.closest("[lang]")?.getAttribute("lang");
    const both = Boolean(label && value && seen(label) && seen(value));
    return { label: label?.textContent, value: value?.textContent, labelLang: lang(label), valueLang: lang(value), seen: both };
  });
}
