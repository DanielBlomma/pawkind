import { useTranslations } from "next-intl";
import { useState } from "react";
import { flushSync } from "react-dom";

export type CopyResult = "copied" | "failed" | null;

/** Copies the link and gives the result. Each copy clears the result first, so the live region speaks again. */
export function useCopyLink(url: string) {
  const [copy, setCopy] = useState<CopyResult>(null);
  async function onCopy() {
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
  return { copy, onCopy };
}

/** Always on the page, so a screen reader says the result of Copy link. A blocked copy shows the link to copy by hand. */
export function CopyStatus({ copy, url }: { copy: CopyResult; url: string }) {
  const t = useTranslations("Donate");
  return (
    <p role="status">
      {copy === "copied" ? t("linkCopied") : null}
      {copy === "failed" ? (
        <>
          {t("copyByHand")} <span className="donate-share-url">{url}</span>
        </>
      ) : null}
    </p>
  );
}
