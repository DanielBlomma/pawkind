import { useTranslations } from "next-intl";

import type { LabelKey } from "../lib/campaignLabels";
import { LabelIcon } from "./labelIcons";

/**
 * The labels of a campaign (B-73): text with a decorative icon, in a border of the text colour, so a label never shows
 * by colour alone (#2126). It shows the first max labels, or all with no max. With no label, it shows nothing.
 */
export function CampaignLabels({ labels = [], max }: { labels?: LabelKey[]; max?: number }) {
  const t = useTranslations("Labels");
  const shown = labels.slice(0, max);
  if (shown.length === 0) return null;
  return (
    <ul className="campaign-labels">
      {shown.map((label) => (
        <li key={label} className="campaign-label">
          <LabelIcon label={label} />
          {t(label)}
        </li>
      ))}
    </ul>
  );
}
