import { useTranslations } from "next-intl";
import type { Ref } from "react";

/** "Step X of 3" and the title of the step. The form moves the focus to it at a new step. */
export function StepHeading({ step, ref }: { step: number; ref: Ref<HTMLHeadingElement> }) {
  const t = useTranslations("NewCampaign");
  const titles = [t("photoTitle"), t("factsTitle"), t("textTitle")];
  return (
    <h1 ref={ref} tabIndex={-1}>
      <span className="new-campaign-step">{t("stepCount", { step })}</span> {titles[step - 1]}
    </h1>
  );
}
