import { pdfBytes } from "../pdfFile";

const pdf = (buffer: Buffer) => ({ name: "vet.pdf", mimeType: "application/pdf", buffer });
const gif = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

/** A text file with the name and the type of a PDF. */
export const textFile = pdf(Buffer.from("The vet needs RM 1,500 for the surgery."));

/** Files with the name of a PDF that the API does not keep, with its exact answer. */
export const badFiles = [
  { file: textFile, answer: [422, "Not a valid image"] },
  { file: pdf(gif), answer: [415, "Wrong file type: use JPEG, PNG or WebP"] },
  { file: pdf(Buffer.concat([pdfBytes(), Buffer.alloc(5 * 1024 * 1024)])), answer: [413, "File too large: the maximum is 5 MB"] },
];
