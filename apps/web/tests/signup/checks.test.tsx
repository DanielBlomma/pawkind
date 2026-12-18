import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), signUp: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/signup", () => ({ signUp: mocks.signUp }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { SignupForm } from "../../components/signup/SignupForm";
import { description, renderIn } from "../new-campaign/helpers";
import { email, fillAndSubmit, name, password, t } from "./helpers";

beforeEach(() => {
  mocks.signUp.mockReset();
  renderIn("en", <SignupForm />);
});
afterEach(cleanup);

// The same rules as the API, checked before a request.
test.each([
  [["", "staff@example.org", "a good password"], "errorEmpty", name],
  [["Happy Tails", " ", "a good password"], "errorEmpty", email],
  [["Happy Tails", "staff.example.org", "a good password"], "errorEmail", email],
  [["Happy Tails", "staff@example.org", "🐶".repeat(11)], "errorShort", password],
] as const)("%j gives %s on the field, with no request", async (values, error, input) => {
  await fillAndSubmit([...values]);
  expect(screen.getByRole("alert").textContent).toContain(t[error]);
  expect(document.activeElement).toBe(input());
  expect(input().getAttribute("aria-invalid")).toBe("true");
  expect(description(input())).toContain(t[error]);
  expect(mocks.signUp).not.toHaveBeenCalled();
});

