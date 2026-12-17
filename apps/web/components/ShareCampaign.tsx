"use client";

import { Button } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

import { getPathname } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";

const subscribe = () => () => {};

/**
 * The optional Share action of the receipt. It shares only the campaign link and a short text: no amount, no receipt reference
 * and no personal data. With the Web Share API it opens the native share sheet. Without it, it gives Copy link and plain links
 * (no script, pixel or SDK of a social network). The receipt renders only in the browser, so window is available here.
 */
export function ShareCampaign({ campaignId, campaignName }: { campaignId: string; campaignName: string }) {
  const t = useTranslations("Donate");
  const locale = useLocale() as Locale;
  const url = `${window.location.origin}${getPathname({ href: `/campaigns/${campaignId}`, locale })}`;
  const text = t("shareText", { campaign: campaignName });
  const nativeShare = useSyncExternalStore(
    subscribe,
    () => typeof navigator.share === "function" && (!navigator.canShare || navigator.canShare({ text, url })),
    () => false,
  );
  // After a failed share, the same click cannot share again, so the donor gets the links.
  const [shareFailed, setShareFailed] = useState(false);
  const [copy, setCopy] = useState<"copied" | "failed" | null>(null);
  const native = nativeShare && !shareFailed;

  async function onShare() {
    try {
      await navigator.share({ text, url });
    } catch (error) {
      // The donor closed the share sheet: that is not an error.
      if (!(error instanceof DOMException && error.name === "AbortError")) setShareFailed(true);
    }
  }

  async function onCopy() {
    // A live region speaks only when its text changes, so each press clears the text first.
    flushSync(() => setCopy(null));
    try {
      await navigator.clipboard.writeText(url);
      setCopy("copied");
    } catch {
      // Without a clipboard API the error is synchronous: wait one microtask, so the empty text is seen before the result.
      await Promise.resolve();
      setCopy("failed");
    }
  }

  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(text);
  const links = [
    [t("shareOnWhatsApp"), `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`],
    [t("shareOnFacebook"), `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`],
    [t("shareOnX"), `https://x.com/intent/post?text=${encodedText}&url=${encodedUrl}`],
  ] as const;

  return (
    <div className="donate-share">
      <p>{t("shareHint", { campaign: campaignName })}</p>
      {/* One button for both modes: after a failed share it becomes Copy link and keeps the focus. */}
      <Button variant="secondary" onClick={native ? onShare : onCopy}>
        {native ? t("share") : t("copyLink")}
      </Button>
      {native ? null : (
        <>
          {/* Always on the page, so a screen reader says the result of Copy link. */}
          <p role="status">
            {copy === "copied" ? t("linkCopied") : null}
            {copy === "failed" ? (
              <>
                {t("copyByHand")} <span className="donate-share-url">{url}</span>
              </>
            ) : null}
          </p>
          <ul>
            {links.map(([name, href]) => (
              // noreferrer: the receipt URL has the receipt reference, so the social network must not get it.
              <li key={href}>
                <a href={href} rel="noreferrer" className="pk-link campaign-text-link">
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
