"use client";

import { Button, StatusMessage, TextField } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { useHydrated } from "../../lib/useHydrated";
import { useLogin } from "./useLogin";

/**
 * Email and password only (B-19). Native fields with the autocomplete values of a login, so paste and password
 * managers work. No CAPTCHA. A wrong login gives one alert, and the password field is empty again.
 */
export function LoginForm() {
  const t = useTranslations("Login");
  const hydrated = useHydrated();
  const errorId = useId();
  const { onSubmit, error, sendingNow } = useLogin();
  const field = { disabled: !hydrated, "aria-invalid": error ? true : undefined, "aria-describedby": error ? errorId : undefined };
  return (
    <>
      <h1>{t("title")}</h1>
      <p>{t("intro")}</p>
      <form onSubmit={onSubmit} noValidate className="pk-card login-form">
        {error && <StatusMessage id={errorId} tone="danger" title={t(error)} />}
        <TextField {...field} label={t("email")} type="email" id="email" name="email" autoComplete="username" />
        <TextField {...field} label={t("password")} type="password" id="password" name="password" autoComplete="current-password" />
        <Button type="submit" disabled={!hydrated}>
          {t(sendingNow ? "sending" : "submit")}
        </Button>
      </form>
    </>
  );
}
