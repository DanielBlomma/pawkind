/** The parts of a share image in px. The photo fills the full width at the top. All the text is in the text box. */
export interface ShareLayout {
  width: number;
  height: number;
  photoHeight: number;
  box: { x: number; y: number; width: number; height: number };
}

/**
 * The two images for social media (B-143). Instagram and TikTok cover parts of a vertical image with their buttons and
 * texts: only x 120-780 and y 288-1248 are free in all of them, so the text box is there and the photo is above it.
 */
export const shareLayouts = {
  square: { width: 1080, height: 1080, photoHeight: 612, box: { x: 72, y: 660, width: 936, height: 360 } },
  vertical: { width: 1080, height: 1920, photoHeight: 740, box: { x: 120, y: 788, width: 660, height: 460 } },
} satisfies Record<string, ShareLayout>;

export type ShareImageSize = keyof typeof shareLayouts;
