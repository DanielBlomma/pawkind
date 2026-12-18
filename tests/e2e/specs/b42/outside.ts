/** In the browser (no imports): Chromium draws the SVG with 40 units of space around the viewBox. A pixel there is cut. */
export async function outsidePixels(text: string) {
  const root = new DOMParser().parseFromString(text, "image/svg+xml").documentElement;
  const [x, y, w, h] = (root.getAttribute("viewBox") ?? "").split(/\s+/).map(Number);
  const pad = 40;
  const scale = 8;
  const width = (w + 2 * pad) * scale;
  const height = (h + 2 * pad) * scale;
  root.setAttribute("viewBox", `${x - pad} ${y - pad} ${w + 2 * pad} ${h + 2 * pad}`);
  root.setAttribute("width", String(width));
  root.setAttribute("height", String(height));
  const blob = new Blob([new XMLSerializer().serializeToString(root)], { type: "image/svg+xml" });
  const image = new Image();
  image.src = URL.createObjectURL(blob);
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  context.drawImage(image, 0, 0);
  const data = context.getImageData(0, 0, width, height).data;
  // 1 device px (1/8 unit) of tolerance for the anti-alias at the edge.
  const [left, top, right, bottom] = [pad * scale - 1, pad * scale - 1, (pad + w) * scale + 1, (pad + h) * scale + 1];
  let outside = 0;
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      if (px >= left && px < right && py >= top && py < bottom) continue;
      if (data[(py * width + px) * 4 + 3] === 0) continue;
      outside++;
      box.left = Math.min(box.left, px / scale - pad + x);
      box.top = Math.min(box.top, py / scale - pad + y);
      box.right = Math.max(box.right, (px + 1) / scale - pad + x);
      box.bottom = Math.max(box.bottom, (py + 1) / scale - pad + y);
    }
  }
  return { outside, box, viewBox: [x, y, w, h], drawn: data.some((value, index) => index % 4 === 3 && value > 0) };
}
