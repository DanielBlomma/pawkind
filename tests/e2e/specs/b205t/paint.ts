/** A colour as red, green and blue. */
export type Color = [red: number, green: number, blue: number];
export type Painting = { src: string; width: number; height: number; corners: Color[] };

/** The centre of each corner block (one fifth of each side), as a part of the width and the height. */
export const centres = [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]];

/** Runs in the page: the animal in this size, with one colour in each corner, as a JPEG in base64. */
export async function paint({ src, width, height, corners }: Painting) {
  const photo = await createImageBitmap(await (await fetch(src)).blob());
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d")!;
  context.drawImage(photo, 0, 0, width, height);
  const [w, h] = [width / 5, height / 5];
  for (const [i, color] of corners.entries()) {
    context.fillStyle = `rgb(${color.join(" ")})`;
    context.fillRect((i % 2) * (width - w), Math.floor(i / 2) * (height - h), w, h);
  }
  const reader = new FileReader();
  reader.readAsDataURL(await canvas.convertToBlob({ type: "image/jpeg", quality: 0.92 }));
  await new Promise((done) => (reader.onload = done));
  return String(reader.result).split(",")[1];
}

/** Runs in the page: the type, the size and the colour at each centre of the image file at this address. */
export async function look([url, places]: readonly [string, number[][]]) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`The photo gave ${answer.status}`);
  const file = await answer.blob();
  const image = await createImageBitmap(file);
  const canvas = new OffscreenCanvas(image.width, image.height);
  const context = canvas.getContext("2d")!;
  context.drawImage(image, 0, 0);
  const colors = places.map(([x, y]) => [...context.getImageData(image.width * x, image.height * y, 1, 1).data].slice(0, 3));
  return { type: file.type, size: [image.width, image.height], colors };
}
