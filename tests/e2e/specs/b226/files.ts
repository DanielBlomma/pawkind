import { randomBytes } from "node:crypto";

import { pdfBytes } from "../pdfFile";

/** 1,000 bytes below the maximum of one file in the API (5 MB, services/api/app/photos/clean.py). */
export const almost5MB = 5 * 1024 * 1024 - 1000;

/** The same image: a JPEG reader ignores the bytes after the end of the image. */
export const fill = (jpeg: Buffer) => Buffer.concat([jpeg, randomBytes(almost5MB - jpeg.length)]);

/** A PDF with a long comment of random text, so that a lost or changed part gives other bytes. */
export function largePdf() {
  const size = almost5MB - pdfBytes("").length;
  const comment = randomBytes(size).toString("hex").slice(0, size - 6); // The offsets in the file get longer also.
  return { name: "vet.pdf", mimeType: "application/pdf", buffer: pdfBytes(comment) };
}
