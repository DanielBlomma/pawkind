"use client";

import { Button } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";

import { getPathname } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import { CopyStatus, useCopyLink } from "./CopyLink";
import { nameLang } from "./nameLang";
import { ShareLinks } from "./ShareLinks";
import { useNativeShare } from "./useNativeShare";

type Props = { campaignId: string; campaignName: string; lang?: string };

/**
 * The optional Share action of the receipt: only a short text and the campaign link, with no amount, receipt reference or
 * personal data. With the Web Share API it opens the share sheet, else it gives Copy link and plain links.
 * The receipt renders only in the browser, so window is available here.
 */
export function ShareCampaign({ campaignId, campaignName, lang }: Props) {
  const t = useTranslations("Donate");
  const locale = useLocale() as Locale;
  const url = `${window.location.origin}${getPathname({ href: `/campaigns/${campaignId}`, locale })}`;
  const text = t("shareText", { campaign: campaignName });
  const { native, onShare } = useNativeShare(text, url);
  const { copy, onCopy } = useCopyLink(url);

  return (
    <div className="donate-share" data-campaign={campaignId}>
      <p>{t.rich("shareHint", { campaign: campaignName, ...nameLang(lang) })}</p>
      {/* One button for both modes, so it keeps the focus when it changes to Copy link. */}
      <Button variant="secondary" onClick={native ? onShare : onCopy} data-visit="share">
        {native ? t("share") : t("copyLink")}
      </Button>
      {native ? null : (
        <>
          <CopyStatus copy={copy} url={url} />
          <ShareLinks text={text} url={url} />
        </>
      )}
    </div>
  );
}
