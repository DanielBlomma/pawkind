"use client";

import { useTranslations } from "next-intl";

import { SharePosts } from "./SharePosts";
import type { KitResult } from "./useShareKit";

/** The open Share kit: the wait, the error with "Try again", or the posts. */
export function KitBody({ kit, tryAgain }: { kit: KitResult; tryAgain: () => void }) {
  const t = useTranslations("ShareKit");
  const waiting = kit === undefined || kit?.state === "in_progress";
  const failed = !waiting && kit?.state !== "ready";
  // One live region for the wait and the error, so a screen reader says the change from one to the other.
  return (
    <>
      <p role="status" className="share-kit-state">
        {waiting ? t("wait") : failed ? t("error") : null}
      </p>
      {kit?.state === "ready" && <SharePosts texts={kit.texts} facts={kit.facts_locale} />}
      {failed && (
        <button type="button" className="pk-button pk-button--secondary" onClick={tryAgain}>
          {t("tryAgain")}
        </button>
      )}
    </>
  );
}
