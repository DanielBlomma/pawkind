/** The parts of a share image in px. The photo fills the full width. All the texts are in the text box, on black. */
export interface ShareLayout {
  width: number;
  height: number;
  photo: { y: number; height: number };
  box: { x: number; y: number; width: number; height: number };
}

/**
 * The two images for social media (B-143). Instagram and TikTok cover parts of a vertical image: the first 288 px, the
 * last 672 px, 120 px at each side, and the button column at the right from y 840. So the text box is above the photo,
 * and only the photo is under the buttons.
 */
export const shareLayouts = {
  square: { width: 1080, height: 1080, photo: { y: 0, height: 648 }, box: { x: 72, y: 692, width: 936, height: 332 } },
  vertical: { width: 1080, height: 1920, photo: { y: 720, height: 1200 }, box: { x: 120, y: 300, width: 840, height: 372 } },
} satisfies Record<string, ShareLayout>;

export type ShareImageSize = keyof typeof shareLayouts;
