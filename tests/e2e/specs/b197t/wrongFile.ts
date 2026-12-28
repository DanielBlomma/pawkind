import { readFileSync } from "node:fs";

/** A GIF with the name and the type of a JPEG, because the file input and the API must read the content. */
export const gif = (path: string) => ({ name: "photo.jpg", mimeType: "image/jpeg", buffer: readFileSync(path) });
