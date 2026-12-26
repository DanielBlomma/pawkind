"use client";

import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { useProgress } from "../useProgress";
import type { ShareImageSize } from "./layouts";
import { makeShareImage } from "./makeShareImage";

/** Gives the function that makes a share image of a published campaign in the language of the page (B-143). */
export function useShareImage() {
  const t = useTranslations("Campaign");
  const locale = useLocale() as Locale;
  const progress = useProgress();
  return (id: string, size: ShareImageSize) => makeShareImage(id, size, { locale, demo: t("demoLabel"), progress });
}
