import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), logIn: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/login", () => ({ logIn: mocks.logIn }));

import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { LoginForm } from "../../components/login/LoginForm";
import { description, renderIn } from "../new-campaign/helpers";
import { email, password, submit, t } from "./helpers";

beforeEach(() => mocks.replace.mockClear());
afterEach(cleanup);

async function logInWith(result: object) {
  mocks.logIn.mockReset().mockResolvedValue(result);
  renderIn("en", <LoginForm />);
  fireEvent.change(email(), { target: { value: "  Staff@example.org " } });
  fireEvent.change(password(), { target: { value: "a password" } });
  await act(async () => fireEvent.click(submit()));
}

test("a wrong login gives an alert, empties the password and puts the focus on it", async () => {
  await logInWith({ error: "wrong" });
  expect(mocks.logIn).toHaveBeenCalledWith("Staff@example.org", "a password");
  expect(screen.getByRole("alert").textContent).toContain(t.errorWrong);
  expect(password().value).toBe("");
  expect(document.activeElement).toBe(password());
  expect(description(password())).toContain(t.errorWrong);
  expect(mocks.replace).not.toHaveBeenCalled();
});

test("no answer of the server gives its own alert", async () => {
  await logInWith({ error: "unavailable" });
  expect(screen.getByRole("alert").textContent).toContain(t.errorUnavailable);
});

test("a good login opens the dashboard of the own shelter", async () => {
  await logInWith({ ok: true });
  expect(mocks.replace).toHaveBeenCalledWith("/en/shelters");
  expect(screen.queryByRole("alert")).toBeNull();
});
