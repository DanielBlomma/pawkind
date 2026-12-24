/** In the browser: each label and value of the source facts, with its language and if the user sees it (#3382). */
export function sourceItems() {
  return [...document.querySelectorAll(".draft-sources dt, .draft-sources dd")].map((item) => {
    const box = item.getBoundingClientRect();
    let cut = false;
    for (let parent = item.parentElement; parent; parent = parent.parentElement) {
      if (getComputedStyle(parent).overflow === "visible") continue;
      const clip = parent.getBoundingClientRect();
      cut ||= box.left < clip.left - 0.5 || box.right > clip.right + 0.5 || box.top < clip.top - 0.5 || box.bottom > clip.bottom + 0.5;
    }
    const drawn = item.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && box.height >= 1;
    return { tag: item.tagName, text: item.textContent ?? "", lang: item.closest("[lang]")?.getAttribute("lang"), seen: drawn && !cut };
  });
}
