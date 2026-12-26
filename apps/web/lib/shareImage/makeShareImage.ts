import type { Locale } from "../../i18n/routing";
import type { Progress } from "../useProgress";
import { draw } from "./draw";
import { readFacts, type ShareImageFacts } from "./facts";
import { shareLayouts, type ShareImageSize } from "./layouts";
import { loadFonts } from "./loadFonts";
import { loadPhoto } from "./photo";

/** The words of a share image in the language of the page (useShareImage). */
export interface ShareImageWords {
  locale: Locale;
  demo: string;
  progress: (facts: Pick<ShareImageFacts, "raised" | "target">) => Progress;
}

const jpegQuality = 0.92;

function toJpeg(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", jpegQuality));
}

/**
 * Makes one image of a published campaign for social media, as JPEG, from the public data of the campaign now.
 * "not-found": the campaign is not published or is unknown. null: the API, the photo or a font does not answer.
 */
export async function makeShareImage(id: string, size: ShareImageSize, words: ShareImageWords) {
  try {
    const facts = await readFacts(id, words.locale);
    if (facts === "not-found") return facts;
    const texts = { demo: words.demo, title: facts.title, progress: words.progress(facts) };
    const [photo] = await Promise.all([loadPhoto(facts.image), loadFonts(texts.title, texts.demo + texts.progress.text)]);
    const layout = shareLayouts[size];
    const canvas = document.createElement("canvas");
    canvas.width = layout.width;
    canvas.height = layout.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    draw(ctx, layout, photo, texts);
    return await toJpeg(canvas);
  } catch {
    return null;
  }
}
