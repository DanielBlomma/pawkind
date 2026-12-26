"use client";

import { useTranslations } from "next-intl";

import { ShareImageItem, type ShareImageProps } from "./ShareImageItem";

/** The square and the vertical image of a published campaign (B-143). They do not need the posts of the kit. */
export function ShareImages(props: ShareImageProps) {
  const t = useTranslations("ShareKit");
  return (
    <div>
      <h4>{t("images")}</h4>
      <ShareImageItem {...props} size="square" />
      <ShareImageItem {...props} size="vertical" />
    </div>
  );
}
