/**
 * In the browser: each image that is not loaded, has another ratio than its file, or is cut. demoLabels.ts checks the
 * Demo label of each demo picture.
 */
export function imageFaults() {
  const width = document.documentElement.clientWidth;
  const cutBy = (element: Element) => {
    const box = element.getBoundingClientRect();
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      if (getComputedStyle(parent).overflow === "visible") continue;
      const clip = parent.getBoundingClientRect();
      if (box.left < clip.left - 0.5 || box.right > clip.right + 0.5 || box.top < clip.top - 0.5 || box.bottom > clip.bottom + 0.5) return parent;
    }
    return null;
  };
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
    if (cutBy(image)) faults.push(`${name} is cut by ${cutBy(image)?.className}`);
  }
  return faults;
}
