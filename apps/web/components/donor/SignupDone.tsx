"use client";

import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { claimReceipt } from "../../lib/donorActions";
import type { Receipt } from "../../lib/receipts";
import { MyAnimalsLink } from "./MyAnimalsLink";
import type { SignupDone as Done } from "./useDonorSignup";

/**
 * The result of the sign-up. The focus goes to the message, because the form is gone. When the receipt did not go
 * into the account, Try again sends the same reference and claim token again.
 */
export function SignupDone({ done, receipt, onDone }: { done: Done; receipt: Receipt; onDone: () => void }) {
  const t = useTranslations("Donor");
  const box = useRef<HTMLDivElement>(null);
  const [retrying, setRetrying] = useState(false);
  useEffect(() => box.current?.focus(), [done]);

  async function retry() {
    setRetrying(true);
    const claimed = await claimReceipt(receipt.reference, receipt.claimToken ?? "").catch(() => false);
    setRetrying(false);
    if (claimed) onDone();
    else box.current?.focus();
  }

  return (
    <div ref={box} tabIndex={-1} className="donor-done">
      {done === "ok" ? (
        <StatusMessage tone="success" title={t("done")} />
      ) : (
        <StatusMessage tone="warning" title={t("claimFailed")}>
          <Button variant="secondary" onClick={retry} disabled={retrying}>
            {t(retrying ? "retrying" : "retry")}
          </Button>
        </StatusMessage>
      )}
      <MyAnimalsLink />
    </div>
  );
}
