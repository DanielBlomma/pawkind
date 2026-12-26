export type Drawing = { src: string; mime: string; width: number; height: number; grain: boolean };

/** Runs in the page: the animal photo in this size, with the grain of a camera, as a file below 5 MB in base64. */
export async function draw({ src, mime, width, height, grain }: Drawing) {
  const photo = await createImageBitmap(await (await fetch(src)).blob());
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  context.imageSmoothingEnabled = grain;
  context.drawImage(photo, 0, 0, width, height);
  const tile = new ImageData(500, 500);
  for (let i = 0; i < tile.data.length; i++) tile.data[i] = i % 4 === 3 ? 40 : Math.random() * 255;
  const noise = new OffscreenCanvas(500, 500);
  noise.getContext("2d")?.putImageData(tile, 0, 0);
  context.fillStyle = context.createPattern(noise, "repeat") ?? "";
  if (grain) context.fillRect(0, 0, width, height);
  let blob = await canvas.convertToBlob({ type: mime, quality: 0.9 });
  for (let quality = 0.8; blob.size >= 5_000_000 && quality > 0; quality -= 0.1) blob = await canvas.convertToBlob({ type: mime, quality });
  const reader = new FileReader();
  reader.readAsDataURL(blob);
  await new Promise((done) => (reader.onload = done));
  return String(reader.result).split(",")[1];
}
