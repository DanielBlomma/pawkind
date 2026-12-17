"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { emptyFacts, type FactsInput } from "../../lib/newCampaign";
import { ErrorSummary } from "./ErrorSummary";
import { FactsStep } from "./FactsStep";
import { PhotoStep } from "./PhotoStep";
import { ReviewStep } from "./ReviewStep";
import type { Errors } from "./types";
import { usePhoto } from "./usePhoto";

/** Screen 5: 1 photo, 2 facts, 3 review. The data is state of this page, so Back keeps it, also the files. */
export function NewCampaignForm() {
  const t = useTranslations("NewCampaign");
  const heading = useRef<HTMLHeadingElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(1);
  const [facts, setFacts] = useState<FactsInput>(emptyFacts);
  const [errors, setErrors] = useState<Errors>({});
  const photo = usePhoto(setErrors);

  /** Shows the errors and moves the focus to the summary. */
  function showErrors(next: Errors) {
    flushSync(() => setErrors(next));
    summary.current?.focus();
  }

  /** Moves the focus to the heading, so a screen reader says "Step X of 3". */
  function goTo(next: number) {
    flushSync(() => {
      setErrors({});
      setStep(next);
    });
    heading.current?.focus();
  }

  const steps = { errors, showErrors, goTo };
  const titles = [t("photoTitle"), t("factsTitle"), t("reviewTitle")];
  return (
    <div className="new-campaign">
      <ErrorSummary ref={summary} errors={errors} />
      <h1 ref={heading} tabIndex={-1}>
        <span className="new-campaign-step">{t("stepCount", { step })}</span> {titles[step - 1]}
      </h1>
      {step === 1 ? <PhotoStep photo={photo} {...steps} /> : null}
      {step === 2 ? <FactsStep facts={facts} setFacts={setFacts} {...steps} /> : null}
      {step === 3 && photo.photo ? <ReviewStep photo={photo.photo} facts={facts} goTo={goTo} /> : null}
    </div>
  );
}
