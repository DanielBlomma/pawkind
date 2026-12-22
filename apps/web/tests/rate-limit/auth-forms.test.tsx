import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), logIn: vi.fn(), signUp: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/login", () => ({ logIn: mocks.logIn }));
vi.mock("../../lib/signup", () => ({ signUp: mocks.signUp }));

import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { LoginForm } from "../../components/login/LoginForm";
import { SignupForm } from "../../components/signup/SignupForm";
import { messages, renderIn } from "../new-campaign/helpers";

afterEach(cleanup);

async function fill(values: [string, string][]) {
  for (const [name, value] of values) {
    fireEvent.change(document.querySelector(`input[name=${name}]`)!, { target: { value } });
  }
  await act(async () => fireEvent.click(screen.getByRole("button")));
}

/** B-33: the rate limit of the API gives an alert that a screen reader says, and the user stays on the form. */
test.each(["en", "ms"] as const)("in %s, a login above the limit shows the too-many alert", async (locale) => {
  mocks.logIn.mockReset().mockResolvedValue({ error: "tooMany" });
  renderIn(locale, <LoginForm />);
  await fill([["email", "staff@example.org"], ["password", "a password"]]);
  expect(screen.getByRole("alert").textContent).toBe(messages[locale].Login.errorTooMany);
  expect(mocks.replace).not.toHaveBeenCalled();
});

test.each(["en", "ms"] as const)("in %s, a sign-up above the limit shows the too-many alert", async (locale) => {
  mocks.signUp.mockReset().mockResolvedValue({ error: "tooMany" });
  renderIn(locale, <SignupForm />);
  await fill([["shelterName", "Happy Tails"], ["email", "new@example.org"], ["password", "a long password"]]);
  expect(screen.getByRole("alert").textContent).toBe(messages[locale].Signup.errorTooMany);
  expect(mocks.replace).not.toHaveBeenCalled();
});
