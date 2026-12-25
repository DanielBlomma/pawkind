"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import type { ShareImageSize } from "../../lib/shareImage/layouts";
import { useShareImage } from "../../lib/shareImage/useShareImage";
import { saveFile } from "./saveFile";
import { useObjectUrl } from "./useObjectUrl";

export type FileState = "idle" | "making" | "done" | "notMade";

/**
 * One share image of a campaign: its preview, and its download. preview: the object URL of the newest image, undefined
 * before the first one, or null when the first one failed. Each download makes a new image, so its progress is the
 * progress at the push, and shows it as the preview. A push while the image is not ready does nothing. An image that
 * comes after the shelter left the page is not used.
 */
export function useImageFile(id: string, size: ShareImageSize, fileName: string) {
  const make = useShareImage();
  const { url, show, isShown } = useObjectUrl();
  const [firstFailed, setFirstFailed] = useState(false);
  const [state, setState] = useState<FileState>("idle");
  const mounted = useRef(false);

  const makeFirst = useEffectEvent(() => make(id, size));
  const showFirst = useEffectEvent((image: Awaited<ReturnType<typeof make>>) => {
    // The image of a faster download is newer.
    if (isShown()) return;
    if (image instanceof Blob) show(image);
    else setFirstFailed(true);
  });
  useEffect(() => {
    let canceled = false;
    mounted.current = true;
    void makeFirst().then((image) => canceled || showFirst(image));
    return () => {
      canceled = true;
      mounted.current = false;
    };
  }, []);

  async function download() {
    if (state === "making") return;
    setState("making");
    const image = await make(id, size);
    if (!mounted.current) return;
    if (image instanceof Blob) saveFile(show(image), fileName);
    setState(image instanceof Blob ? "done" : "notMade");
  }

  return { preview: url ?? (firstFailed ? null : undefined), state, download };
}
