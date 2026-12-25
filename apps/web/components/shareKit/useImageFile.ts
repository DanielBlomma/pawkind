"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import type { ShareImageSize } from "../../lib/shareImage/layouts";
import { useShareImage } from "../../lib/shareImage/useShareImage";
import { saveFile } from "./saveFile";

export type FileState = "idle" | "making" | "done" | "notMade";

/**
 * One share image of a campaign: its preview, and its download. preview: the object URL of the newest image, undefined
 * before the first one, or null when the first one failed. Each download makes a new image, so its progress is the
 * progress at the push, and shows it as the preview. A push while the image is not ready does nothing.
 */
export function useImageFile(id: string, size: ShareImageSize, fileName: string) {
  const make = useShareImage();
  const [preview, setPreview] = useState<string | null | undefined>(undefined);
  const [state, setState] = useState<FileState>("idle");
  const url = useRef<string>(undefined);

  function show(image: Blob) {
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = URL.createObjectURL(image);
    setPreview(url.current);
    return url.current;
  }

  const makeFirst = useEffectEvent(() => make(id, size));
  const showFirst = useEffectEvent((image: Awaited<ReturnType<typeof make>>) => {
    // A download was faster: its image is newer.
    if (url.current) return;
    if (image instanceof Blob) show(image);
    else setPreview(null);
  });
  useEffect(() => {
    void makeFirst().then((image) => showFirst(image));
    return () => void (url.current && URL.revokeObjectURL(url.current));
  }, []);

  async function download() {
    if (state === "making") return;
    setState("making");
    const image = await make(id, size);
    if (image instanceof Blob) saveFile(show(image), fileName);
    setState(image instanceof Blob ? "done" : "notMade");
  }

  return { preview, state, download };
}
