/** In the browser: the box of an image, its fit, and each ancestor that hides its overflow and cuts the image. */
export function imageBox(element: HTMLImageElement) {
  const box = element.getBoundingClientRect();
  // An ancestor that hides its overflow must hold the full image box.
  const clipped = [];
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (getComputedStyle(parent).overflow === "visible") continue;
    const area = parent.getBoundingClientRect();
    const inside =
      box.left >= area.left - 0.5 &&
      box.top >= area.top - 0.5 &&
      box.right <= area.right + 0.5 &&
      box.bottom <= area.bottom + 0.5;
    if (!inside) clipped.push(parent.tagName);
  }
  return {
    loaded: element.naturalWidth > 0,
    ratio: box.width / box.height,
    fit: getComputedStyle(element).objectFit,
    insidePage: box.left >= -0.5 && box.right <= document.documentElement.clientWidth + 0.5,
    clipped,
  };
}
