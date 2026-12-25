"use client";

import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { ItemKind } from "../../lib/moderationItem";
import { useHydrated } from "../../lib/useHydrated";
import type { Done } from "./DecisionResult";
import { CauseField } from "./CauseField";
import { itemName } from "./itemName";
import { ReasonField } from "./ReasonField";
import { useDecision } from "./useDecision";

type Props = { kind: ItemKind; id: string; name: string; lang?: string; onDone: (done: Done) => void; needsCause?: boolean; pending?: boolean };

/**
 * Approve, or Reject with a reason. The controls wait for the hydration (#2413) and for the request. A campaign in
 * review without a type of help gets it at the approval, and Approve waits for the end of the translation (B-66).
 */
export function DecisionForm(props: Props) {
  const t = useTranslations("Moderation");
  const { reason, cause, send, sendingNow, emptyCount, error } = useDecision(props);
  const disabled = !useHydrated() || sendingNow;
  return (
    <fieldset className="pk-fieldset moderation-decision">
      <legend className="pk-legend">{t.rich("decisionTitle", itemName(props.name, props.lang))}</legend>
      {error && <StatusMessage tone="danger" title={t(`errors.${error}`)} />}
      {props.needsCause && <CauseField ref={cause} invalid={error === "cause"} disabled={disabled} />}
      <ReasonField ref={reason} emptyCount={emptyCount} disabled={disabled} />
      <div className="new-campaign-actions">
        <Button onClick={() => send("approve")} disabled={disabled || props.pending}>
          {t("approve")}
        </Button>
        <Button variant="secondary" onClick={() => send("reject")} disabled={disabled}>
          {t("reject")}
        </Button>
      </div>
    </fieldset>
  );
}
