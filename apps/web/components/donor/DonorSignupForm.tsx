"use client";

import { Button, StatusMessage, TextField } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { Link } from "../../i18n/navigation";
import type { DonorField, DonorProblem } from "../../lib/donorCheck";
import { useHydrated } from "../../lib/useHydrated";

interface Props {
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  problem: DonorProblem | null;
  sendingNow: boolean;
}

/**
 * Email and password only (B-119, #2215). Native fields with the autocomplete values of a new account, so paste and
 * password managers work. An email that has an account gives the alert with a link to the login.
 */
export function DonorSignupForm({ onSubmit, problem, sendingNow }: Props) {
  const t = useTranslations("Donor");
  const hydrated = useHydrated();
  const errorId = useId();
  const field = (name: DonorField) => {
    const marked = problem?.field === name;
    const describedBy = marked ? errorId : undefined;
    return { id: `donor-${name}`, name, disabled: !hydrated, "aria-invalid": marked || undefined, "aria-describedby": describedBy };
  };
  return (
    <form onSubmit={onSubmit} noValidate className="login-form donor-form">
      {problem && (
        <StatusMessage id={errorId} tone="danger" title={t(problem.error)}>
          {problem.error === "errorTaken" && (
            <Link href="/shelters/login" className="pk-link">
              {t("logIn")}
            </Link>
          )}
        </StatusMessage>
      )}
      <TextField {...field("email")} label={t("email")} type="email" autoComplete="username" maxLength={320} />
      <TextField
        {...field("password")}
        label={t("password")}
        hint={t("passwordHint")}
        type="password"
        autoComplete="new-password"
        maxLength={1024}
      />
      <Button type="submit" disabled={!hydrated}>
        {t(sendingNow ? "sending" : "submit")}
      </Button>
    </form>
  );
}
