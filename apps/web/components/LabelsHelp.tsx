import { useTranslations } from "next-intl";
import { Fragment } from "react";

import { labelKeys } from "../lib/campaignLabels";
import { LabelIcon } from "./labelIcons";

/** The part of the help page that explains each campaign label (B-73). All text comes from the message files. */
export function LabelsHelp() {
  const t = useTranslations();
  return (
    <div className="pk-card">
      <h2>{t("Help.labelsTitle")}</h2>
      <p>{t("Help.labelsIntro")}</p>
      {labelKeys.map((label) => (
        <Fragment key={label}>
          <h3 className="help-label">
            <LabelIcon label={label} />
            {t(`Labels.${label}`)}
          </h3>
          <p>{t(`Help.labelTexts.${label}`)}</p>
        </Fragment>
      ))}
    </div>
  );
}
