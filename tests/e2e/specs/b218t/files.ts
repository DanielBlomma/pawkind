import type { Page } from "@playwright/test";

import type { File } from "../b156/steps";
import { realPhoto, type Upload } from "../b197t/realPhoto";
import { pdfBytes } from "../pdfFile";

export const MB = 1024 * 1024;

/** The file with zeros after its end, in exactly this number of bytes. A photo reader does not read the zeros. */
export const ofSize = (file: Upload, bytes: number): Upload => ({
  ...file,
  buffer: Buffer.concat([file.buffer, Buffer.alloc(bytes - file.buffer.length)]),
});

/** A photo of the dog (1200 x 900) of one byte less than 5 MB. */
export const largestPhoto = async (page: Page) => ofSize(await realPhoto(page, "jpeg", 1200, 900), 5 * MB - 1);

/** A PDF of one byte less than 5 MB. */
export function largestPdf(): File {
  const text = "x".repeat(5 * MB - 1024);
  const missing = 5 * MB - 1 - pdfBytes(text).length;
  return { name: "vet-estimate.pdf", mimeType: "application/pdf", buffer: pdfBytes(text + "x".repeat(missing)) };
}
