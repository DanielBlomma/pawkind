"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { localDate } from "../../lib/receipts";
import { ErrorSummary } from "../newCampaign/ErrorSummary";
import type { Errors } from "../newCampaign/types";
import { usePhoto } from "../newCampaign/usePhoto";
import { PreviewStep } from "./PreviewStep";
import { WriteStep } from "./WriteStep";

/** Screen 7: write the update, preview it, then approve and publish it. Back keeps the text and the photo. */
export function UpdateForm({ campaignId, campaignName }: { campaignId: string; campaignName: string }) {
  const t = useTranslations("Update");
  const heading = useRef<HTMLHeadingElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState(false);
  const [text, setText] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const photo = usePhoto(setErrors);

  /** Shows the step and moves the focus to its heading. */
  function goTo(next: boolean) {
    flushSync(() => {
      setErrors({});
      setPreview(next);
    });
    heading.current?.focus();
  }

  function onPreview() {
    if (photo.reading) return;
    if (text.trim()) return goTo(true);
    flushSync(() => setErrors({ text: t("textRequired") }));
    summary.current?.focus();
  }

  const update = { campaignId, date: localDate(new Date()), text: text.trim(), photo: photo.photo?.url };
  return (
    <div className="new-campaign">
      <ErrorSummary ref={summary} errors={errors} />
      <h1 ref={heading} tabIndex={-1}>
        {preview ? t("previewTitle") : t("title")}
      </h1>
      <p className="shelter-name">{t("campaign", { campaign: campaignName })}</p>
      {preview ? (
        <PreviewStep update={update} onChange={() => goTo(false)} />
      ) : (
        <WriteStep text={text} setText={setText} photo={photo} errors={errors} onPreview={onPreview} />
      )}
    </div>
  );
}
