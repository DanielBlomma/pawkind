"use client";

import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { claimReceipt } from "../../lib/donorActions";
import type { SignupDone as Done } from "../../lib/donorTypes";
import { setPending } from "../../lib/pendingClaims";
import type { Receipt } from "../../lib/receipts";
import { MyAnimalsLink } from "./MyAnimalsLink";

/**
 * The result of the sign-up. After the push, the focus goes to the message, because the form is gone. When the receipt is not in the
 * account, Try again sends the same reference and claim token again. A Follow that the account did not save gives an
 * alert: the Follow button of the receipt then saves it again.
 */
type Props = { done: Done; receipt: Receipt; focus: boolean };

export function SignupDone({ done, receipt, focus }: Props) {
  const t = useTranslations("Donor");
  const box = useRef<HTMLDivElement>(null);
  const [claimed, setClaimed] = useState(done.claimed);
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    if (focus) box.current?.focus();
  }, [focus]);

  async function retry() {
    setRetrying(true);
    const ok = await claimReceipt(receipt.reference, receipt.claimToken ?? "").catch(() => false);
    setRetrying(false);
    if (ok) setPending(receipt.reference, false);
    setClaimed(ok);
    box.current?.focus();
  }

  return (
    <div ref={box} tabIndex={-1} className="donor-done">
      {claimed ? (
        <StatusMessage tone="success" title={t("done")} />
      ) : (
        <StatusMessage tone="warning" title={t("claimFailed")}>
          <Button variant="secondary" onClick={retry} disabled={retrying}>
            {t(retrying ? "retrying" : "retry")}
          </Button>
        </StatusMessage>
      )}
      {!done.followSaved && <StatusMessage tone="danger" title={t("followError")} />}
      <MyAnimalsLink />
    </div>
  );
}
