/** In a blank page (no imports): the RGBA pixels of each PNG picture. */
export async function rgba(sources: string[]) {
  const all = [];
  for (const source of sources) {
    const image = new Image();
    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    all.push(Array.from(context.getImageData(0, 0, canvas.width, canvas.height).data));
  }
  return all;
}
