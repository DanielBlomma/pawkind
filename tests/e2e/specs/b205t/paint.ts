export type Painting = { src: string; width: number; height: number };

/** Runs in the page: the animal in this size, as a JPEG in base64. */
export async function paint({ src, width, height }: Painting) {
  const photo = await createImageBitmap(await (await fetch(src)).blob());
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext("2d")!.drawImage(photo, 0, 0, width, height);
  photo.close();
  const reader = new FileReader();
  reader.readAsDataURL(await canvas.convertToBlob({ type: "image/jpeg", quality: 0.92 }));
  await new Promise((done) => (reader.onload = done));
  return String(reader.result).split(",")[1];
}

/** Runs in the page: the type and the size of the image file at this address, and the colours of a small copy of it. */
export async function look(url: string) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`The photo gave ${answer.status}`);
  const file = await answer.blob();
  const image = await createImageBitmap(file);
  const size = [image.width, image.height];
  const context = new OffscreenCanvas(40, 40).getContext("2d")!;
  context.imageSmoothingQuality = "medium";
  context.drawImage(image, 0, 0, 40, 40);
  image.close(); // A photo of 25 million pixels needs 100 MB in the browser.
  return { type: file.type, size, small: [...context.getImageData(0, 0, 40, 40).data] };
}
