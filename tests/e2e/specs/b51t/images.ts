/**
 * In the browser: each image that is not shown in full. The image must be loaded, have the ratio of its file
 * (object-fit cover would cut it), be inside the page width and not be cut by a parent. A demo drawing (/demo/) or a
 * demo photo (/photos/) must have a visible Demo label in its card, photo block or main content.
 */
export function imageFaults() {
  const width = document.documentElement.clientWidth;
  const faults: string[] = [];
  for (const image of document.body.querySelectorAll("img")) {
    const box = image.getBoundingClientRect();
    if (box.width <= 1 && box.height <= 1) continue;
    const name = image.getAttribute("src")?.slice(0, 60) ?? "";
    if (!image.complete || image.naturalWidth === 0) faults.push(`${name} is not loaded`);
    const ratio = image.naturalWidth / image.naturalHeight / (box.width / box.height);
    const fit = getComputedStyle(image).objectFit;
    if (Math.abs(ratio - 1) > 0.02 && !["contain", "scale-down"].includes(fit)) faults.push(`${name} has another ratio`);
    if (box.left < -0.5 || box.right > width + 0.5) faults.push(`${name} is outside the page`);
    for (let parent = image.parentElement; parent; parent = parent.parentElement) {
      if (getComputedStyle(parent).overflow === "visible") continue;
      const clip = parent.getBoundingClientRect();
      const out = box.left < clip.left - 0.5 || box.right > clip.right + 0.5 || box.top < clip.top - 0.5 || box.bottom > clip.bottom + 0.5;
      if (out) faults.push(`${name} is cut by ${parent.tagName}.${parent.className}`);
    }
    if (!/^\/(demo|photos)\//.test(name)) continue;
    const label = image.closest(".pk-card, .discover-photo, main")?.querySelector(".demo-label");
    if (!label || label.getBoundingClientRect().height < 1) faults.push(`${name} has no visible Demo label`);
  }
  return faults;
}
