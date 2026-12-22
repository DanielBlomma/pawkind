import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { isPhotoFile } from "../../lib/newCampaign";
import { photoDataUrl } from "../../lib/photoDataUrl";
import { photoSha256 } from "../../lib/photoHash";
import type { Errors, Photo } from "./types";

/** The photo of step 1. Only the last selection counts: a slow read of an earlier photo does not replace it. */
export function usePhoto(setErrors: (errors: Errors) => void) {
  const t = useTranslations("NewCampaign");
  const [photo, setPhoto] = useState<Photo | null>(null);
  /** True while the browser reads the selected photo. Continue waits for it. */
  const [reading, setReading] = useState(false);
  const request = useRef(0);

  async function select(file: File) {
    const current = ++request.current;
    setPhoto(null);
    setReading(true);
    try {
      if (!isPhotoFile(file)) throw new Error("Not a photo");
      const [url, sha256] = await Promise.all([photoDataUrl(file), photoSha256(file)]);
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
