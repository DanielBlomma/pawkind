"use client";

import { Button, StatusMessage, TextField } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { Link } from "../../i18n/navigation";
import type { SignupField } from "../../lib/signupCheck";
import { useHydrated } from "../../lib/useHydrated";
import { useSignup } from "./useSignup";

/**
 * Shelter name, email and password only (B-62, #2215). Native fields with the autocomplete values of a new account, so
 * paste and password managers work. No CAPTCHA. An error gives one alert and marks the field.
 */
export function SignupForm() {
  const t = useTranslations("Signup");
  const hydrated = useHydrated();
  const errorId = useId();
  const { onSubmit, problem, sendingNow } = useSignup();
  const field = (name: SignupField) => {
    const marked = problem?.field === name;
    return { id: name, name, disabled: !hydrated, "aria-invalid": marked || undefined, "aria-describedby": marked ? errorId : undefined };
  };
  return (
    <>
      <h1>{t("title")}</h1>
      <p>{t("intro")}</p>
      <form onSubmit={onSubmit} noValidate className="pk-card login-form">
        {problem && <StatusMessage id={errorId} tone="danger" title={t(problem.error)} />}
        <TextField {...field("shelterName")} label={t("shelterName")} autoComplete="organization" maxLength={200} />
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
      <p>
        {t("haveAccount")}{" "}
        <Link href="/shelters/login" className="pk-link">
          {t("logIn")}
        </Link>
      </p>
    </>
  );
}
