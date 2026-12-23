"use client";

import { useTranslations } from "next-intl";

import { isPending } from "../../lib/pendingClaims";
import type { Receipt } from "../../lib/receipts";
import type { ReceiptRole } from "../../lib/receiptRole";
import { DonorSignupForm } from "./DonorSignupForm";
import { MyAnimalsLink } from "./MyAnimalsLink";
import { SignupDone } from "./SignupDone";
import { useDonorSignup } from "./useDonorSignup";

interface Props {
  role: ReceiptRole;
  receipt: Receipt;
  animal: { id: string; name: string };
  /** Tells ReceiptNext if the new account saved the local Follow. */
  onFollowSaved: (saved: boolean) => void;
}

/**
 * The optional donor account on the receipt (B-119, #3113). Without login: a short form, then the result. A donor
 * gets a link to "My animals", or Try again after a reload when the receipt is not in the account yet. Shelter staff
 * and the moderator get nothing.
 */
export function ReceiptAccount({ role, receipt, animal, onFollowSaved }: Props) {
  const t = useTranslations("Donor");
  const signup = useDonorSignup(receipt, animal.id, onFollowSaved);
  const pending = role === "donor" && isPending(receipt.reference);
  const done = signup.done ?? (pending ? { claimed: false, followSaved: true } : null);
  if (role === "other" && !done) return null;
  return (
    <section aria-labelledby="donor-account" className="donor-account">
      <h2 id="donor-account">{t("offerTitle", { animal: animal.name })}</h2>
      {/* After the sign-up the page loads the role again (donor), so the result comes first. */}
      {done ? (
        <SignupDone done={done} receipt={receipt} focus={Boolean(signup.done)} />
      ) : role === "donor" ? (
        <>
          <p>{t("loggedIn")}</p>
          <MyAnimalsLink />
        </>
      ) : (
        <>
          <p>{t("offerText")}</p>
          <DonorSignupForm onSubmit={signup.onSubmit} problem={signup.problem} sendingNow={signup.sendingNow} />
        </>
      )}
    </section>
  );
}
