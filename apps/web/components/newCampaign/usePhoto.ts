import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { isPhotoFile } from "../../lib/newCampaign";
import { photoDataUrl } from "../../lib/photoDataUrl";
import { photoSha256 } from "../../lib/photoHash";
import type { Errors, Photo } from "./types";

/**
 * The photo of step 1. Only the last selection counts: a slow read of an earlier photo does not replace it. onRead gets
 * the JPEG copy at each selection (the B-144 suggestion).
 */
export function usePhoto(setErrors: (errors: Errors) => void, onRead?: (url: Promise<string>) => void, first?: Photo) {
  const t = useTranslations("NewCampaign");
  const [photo, setPhoto] = useState<Photo | null>(first ?? null);
  /** True while the browser reads the selected photo. Continue waits for it. */
  const [reading, setReading] = useState(false);
  const request = useRef(0);

  async function select(file: File) {
    const current = ++request.current;
    setPhoto(null);
    setReading(true);
    const read = isPhotoFile(file) ? Promise.all([photoDataUrl(file), photoSha256(file)]) : Promise.reject(new Error("Not a photo"));
    onRead?.(read.then(([url]) => url));
    try {
      const [url, sha256] = await read;
      if (current !== request.current) return;
      setPhoto({ file, url, sha256 });
      setErrors({});
    } catch {
      if (current !== request.current) return;
      setErrors({ photo: t("errors.photoType") });
    }
    setReading(false);
  }

  return { photo, reading, select };
}

export type PhotoState = ReturnType<typeof usePhoto>;
