"use client";

import { useTranslations } from "next-intl";

import type { ShareImageSize } from "../../lib/shareImage/layouts";
import { ShareImagePreview } from "./ShareImagePreview";
import { StatusNote } from "./StatusNote";
import { useImageFile, type FileState } from "./useImageFile";

export type ShareImageProps = {
  id: string;
  /** The id of the card heading, which says which campaign the image is for. */
  heading: string;
  animal: string;
  /** The alt text of the picture in the image: a photo or a demo drawing. */
  picture: string;
};

/** The text of the live region. Empty before the first push. */
function useStateText(size: ShareImageSize, state: FileState) {
  const t = useTranslations("ShareKit");
  if (state === "idle") return "";
  return t(state === "done" ? `image.${size}.done` : state);
}

/**
 * One image for social media: a small preview, where it fits, and its download. While the image is not ready, the button
 * is unavailable (aria-disabled), so the focus stays on it.
 */
export function ShareImageItem({ id, heading, animal, picture, size }: ShareImageProps & { size: ShareImageSize }) {
  const t = useTranslations("ShareKit");
  const { preview, state, download } = useImageFile(id, size, t(`image.${size}.file`, { animal }));
  const text = useStateText(size, state);
  return (
    <div className="share-image">
      <ShareImagePreview size={size} url={preview} picture={picture} />
      <div className="share-image-text">
        <h5>{t(`image.${size}.title`)}</h5>
        <button
          type="button"
          className="pk-button pk-button--secondary"
          aria-describedby={heading}
          aria-disabled={state === "making" || undefined}
          onClick={() => void download()}
        >
          {t(`image.${size}.download`)}
        </button>
        <StatusNote text={text} className="share-image-note" />
      </div>
    </div>
  );
}
