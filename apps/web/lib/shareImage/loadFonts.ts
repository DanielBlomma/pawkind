import { textFont, titleFont, type Font } from "./drawText";

/** The font must have the letters of PawKind, so no face means that the page does not have the font. */
async function loadFont(font: Font, text: string) {
  const faces = await document.fonts.load(font(40), "PawKind");
  if (faces.length === 0) throw new Error(`The font is missing: ${font(40)}`);
  // The other letters of the text, for example latin-ext. The browser shows a letter that no file has in its own font.
  await document.fonts.load(font(40), text);
}

/** Loads the fonts of the app for the texts of a share image, because a canvas does not wait for a font. */
export async function loadFonts(title: string, text: string) {
  await Promise.all([loadFont(titleFont, title), loadFont(textFont, text)]);
}
