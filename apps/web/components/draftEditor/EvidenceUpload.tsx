import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { EvidenceFileField } from "../newCampaign/EvidenceFileField";
import type { OwnEvidence } from "./useOwnEvidence";

/**
 * The evidence file of a draft of an approved shelter (B-156): the state of the file in words, and the field while the API
 * has no file, or when it is not sure. "Saved" shows only after the API said it.
 */
export function EvidenceUpload({ evidence, disabled }: { evidence: OwnEvidence; disabled: boolean }) {
  const t = useTranslations("DraftEditor.evidence");
  const again = useTranslations("DraftEditor")("photoRetry");
  const fileError = useTranslations("NewCampaign.errors.evidence");
  const { state, select, retry } = evidence;
  switch (state) {
    case "checking":
    case "saving":
      return <StatusMessage tone="info" title={t(state)} />;
    case "saved":
      return (
        <StatusMessage tone="success" title={t("saved")}>
          <p>{t("private")}</p>
        </StatusMessage>
      );
    case "conflict":
      return <StatusMessage tone="danger" title={t("conflict")} className="donate-error" />;
    case "unknown":
    case "unclear":
      return (
        <>
          <StatusMessage tone="danger" title={t(state)} className="donate-error">
            <Button variant="secondary" onClick={retry} disabled={disabled}>
              {again}
            </Button>
          </StatusMessage>
          {state === "unknown" && <EvidenceFileField onFile={select} disabled={disabled} />}
        </>
      );
    default:
      return <EvidenceFileField {...(state === "missing" ? { note: t("missing") } : { error: fileError(state) })} onFile={select} disabled={disabled} />;
  }
}
