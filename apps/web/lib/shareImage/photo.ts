const timeoutMs = 15_000;

/** The photo of the campaign, ready to draw. A photo that does not answer or that is not an image throws. */
export async function loadPhoto(path: string): Promise<HTMLImageElement> {
  const response = await fetch(path, { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error(`The photo gives ${response.status}`);
  const url = URL.createObjectURL(await response.blob());
  try {
    const photo = new Image();
    photo.src = url;
    await photo.decode();
    return photo;
  } finally {
    URL.revokeObjectURL(url);
  }
}
