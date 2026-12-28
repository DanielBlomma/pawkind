import { useTranslations } from "next-intl";

import { evidenceTypes } from "../../lib/evidenceFile";
import { useDashboard } from "../DashboardContext";
import { FileField } from "./FileField";

interface Props {
  /** A text before the hint. */
  note?: string;
  error?: string;
  selected?: string;
  onFile: (file: File) => void;
  disabled?: boolean;
}

/**
 * The evidence field of the new campaign form and of the draft page (B-156). Only an approved shelter sends the file to the
 * API, so the hint of the demo and of a shelter that waits for review says that the file stays in the browser.
 */
export function EvidenceFileField({ note, ...field }: Props) {
  const t = useTranslations("NewCampaign");
  const hint = useDashboard().api ? t("evidenceHintOwn") : t("evidenceHint");
  return <FileField id="evidence" accept={evidenceTypes.join()} label={t("evidenceLabel")} hint={note ? `${note} ${hint}` : hint} {...field} />;
}
