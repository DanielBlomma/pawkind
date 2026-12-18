import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), signUp: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/signup", () => ({ signUp: mocks.signUp }));

import { cleanup, createEvent, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { SignupForm } from "../../components/signup/SignupForm";
import { description, renderIn } from "../new-campaign/helpers";
import { email, fillAndSubmit, name, password, submit, t } from "./helpers";

beforeEach(() => {
  mocks.signUp.mockResolvedValue({ ok: true });
  renderIn("en", <SignupForm />);
});
afterEach(cleanup);

test("only shelter name, email and password, with the input purpose of a new account", () => {
  const purpose = [name(), email(), password()].map((input) => [input.type, input.name, input.autocomplete]);
  expect(purpose).toEqual([["text", "shelterName", "organization"], ["email", "email", "username"], ["password", "password", "new-password"]]);
  expect(description(password())).toBe(t.passwordHint);
  // No CAPTCHA.
  expect(document.querySelectorAll("input, iframe, img, canvas")).toHaveLength(3);
  expect(submit().getAttribute("type")).toBe("submit");
});

test("nothing stops a paste in the fields", () => {
  for (const input of [name(), email(), password()]) {
    const paste = createEvent.paste(input, { clipboardData: { getData: () => "pasted" } });
    fireEvent(input, paste);
    expect(paste.defaultPrevented).toBe(false);
  }
});

test("a good sign-up trims the name and email, and opens the own dashboard", async () => {
  await fillAndSubmit(["  Happy Tails ", " staff@example.org ", "  a good password"]);
  expect(mocks.signUp).toHaveBeenCalledWith("Happy Tails", "staff@example.org", "  a good password");
  expect(mocks.replace).toHaveBeenCalledWith("/en/shelters");
  expect(screen.queryByRole("alert")).toBeNull();
});
