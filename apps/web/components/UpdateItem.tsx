import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";

import type { Locale } from "../i18n/routing";
import { formatDate } from "../lib/date";
import type { ShownUpdate } from "../lib/updateList";

/**
 * One update as donors see it: the date, the text and an optional photo. The campaign page and the preview use it.
 * The text is a plain React text node, so text such as <a> or <script> never becomes HTML or an action (#2135).
 */
export function UpdateItem({ update }: { update: Omit<ShownUpdate, "key"> }) {
  const t = useTranslations("Campaign");
  const locale = useLocale() as Locale;
  return (
    <li>
      <time dateTime={update.date} className="campaign-update-date">
        {formatDate(update.date, locale)}
      </time>
      <p className="campaign-update-text" lang={update.lang}>
        {update.text}
      </p>
      {update.photo ? (
        <Image className="campaign-update-photo" src={update.photo} alt={t("updatePhotoAlt")} width={640} height={480} unoptimized />
      ) : null}
    </li>
  );
}
