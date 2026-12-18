import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), signUp: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/signup", () => ({ signUp: mocks.signUp }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { SignupForm } from "../../components/signup/SignupForm";
import { renderIn } from "../new-campaign/helpers";
import { email, fillAndSubmit, submit, t } from "./helpers";

afterEach(cleanup);

test("an email that has an account gives an alert on the email field, and allows a new try", async () => {
  mocks.signUp.mockReset().mockResolvedValue({ error: "taken" });
  renderIn("en", <SignupForm />);
  await fillAndSubmit(["Happy Tails", "staff@example.org", "a good password"]);
  expect(screen.getByRole("alert").textContent).toContain(t.errorTaken);
  expect(document.activeElement).toBe(email());
  expect(email().getAttribute("aria-invalid")).toBe("true");
  expect(mocks.replace).not.toHaveBeenCalled();
  await fillAndSubmit(["Happy Tails", "other@example.org", "a good password"]);
  expect(mocks.signUp).toHaveBeenCalledTimes(2);
});

test.each([
  ["invalid", () => mocks.signUp.mockResolvedValue({ error: "invalid" }), t.errorInvalid],
  ["unavailable", () => mocks.signUp.mockResolvedValue({ error: "unavailable" }), t.errorUnavailable],
  ["a failed request", () => mocks.signUp.mockRejectedValue(new Error("network")), t.errorUnavailable],
])("%s gives its alert, and the button works again", async (_name, stub, text) => {
  mocks.signUp.mockReset();
  stub();
  renderIn("en", <SignupForm />);
  await fillAndSubmit(["Happy Tails", "staff@example.org", "a good password"]);
  expect(screen.getByRole("alert").textContent).toContain(text);
  expect(submit().textContent).toBe(t.submit);
  expect(mocks.replace).not.toHaveBeenCalled();
});
