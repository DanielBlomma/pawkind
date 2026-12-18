/** In the browser (no imports): the RGBA pixels of the screenshot and of the drawing at the same size. */
export async function drawingPixels(element: HTMLImageElement, png: string) {
  const load = async (src: string) => {
    const picture = new Image();
    picture.src = src;
    await picture.decode();
    return picture;
  };
  const seenImage = await load(`data:image/png;base64,${png}`);
  const width = seenImage.naturalWidth;
  const height = seenImage.naturalHeight;
  const pixels = (source: HTMLImageElement) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d")!;
    context.drawImage(source, 0, 0, width, height);
    return context.getImageData(0, 0, width, height).data;
  };
  const seen = pixels(seenImage);
  const reference = pixels(await load(element.currentSrc));
  const svg = new DOMParser().parseFromString(await (await fetch(element.currentSrc)).text(), "image/svg+xml");
  const fill = svg.querySelector("rect")?.getAttribute("fill") ?? "";
  // The ring check skips the round corners.
  const radius = Math.ceil(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0) + 2;
  return { width, height, seen, reference, fill, radius };
}

export type Pixels = Awaited<ReturnType<typeof drawingPixels>>;
