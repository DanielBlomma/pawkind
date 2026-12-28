const json = (status: number, detail: unknown) => () => Response.json({ detail }, { status });
/** The API refuses a photo with too many pixels. */
export const pixels = json(413, "Image too large: the maximum for WebP is 13 million pixels");
/** The other refusals of a photo: the API, the forward route (lib/apiForward.ts) and a proxy with no JSON. */
export const others = {
  "more than 5 MB": json(413, "File too large: the maximum is 5 MB"),
  "the body limit of the forward": json(413, "Too large"),
  "a 413 with no JSON": () => new Response("<html>413</html>", { status: 413 }),
  "a 413 with JSON null": () => Response.json(null, { status: 413 }),
  "a 413 with a detail that is not a text": json(413, [{ msg: "Image too large:" }]),
  "a wrong type": json(415, "Wrong file type: use JPEG, PNG or WebP"),
  "no image": json(422, "Not a valid image"),
};
