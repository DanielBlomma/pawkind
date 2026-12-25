import { readFileSync } from "node:fs";

import { file } from "./edit";

const WRONG_TYPE = { detail: "Wrong file type: use JPEG, PNG or WebP" };
const NOT_AN_IMAGE = { detail: "Not a valid image" };

/** The wrong files with the answer of the API: a GIF, a GIF with a JPEG name and type, a TIFF and an SVG. */
export function refusedFiles() {
  const gif = readFileSync(file("photo.gif"));
  return [
    [file("photo.gif"), 415, WRONG_TYPE],
    [{ name: "photo.jpg", mimeType: "image/jpeg", buffer: gif }, 415, WRONG_TYPE],
    [file("photo.tif"), 415, WRONG_TYPE],
    [file("photo.svg"), 422, NOT_AN_IMAGE],
  ] as const;
}
