import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), logIn: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/login", () => ({ logIn: mocks.logIn }));

import { cleanup, createEvent, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { LoginForm } from "../../components/login/LoginForm";
import { renderIn } from "../new-campaign/helpers";
import { email, password, submit, t } from "./helpers";

afterEach(cleanup);

test("only email and password, with the input purpose of a login", () => {
  renderIn("en", <LoginForm />);
  expect([email().type, email().name, email().autocomplete]).toEqual(["email", "email", "username"]);
  expect([password().type, password().name, password().autocomplete]).toEqual(["password", "password", "current-password"]);
  // No CAPTCHA: no other input, no frame, no picture.
  expect(document.querySelectorAll("input, iframe, img, canvas")).toHaveLength(2);
  expect(submit().getAttribute("type")).toBe("submit");
});

test("nothing stops a paste in the fields", () => {
  renderIn("en", <LoginForm />);
  for (const input of [email(), password()]) {
    const paste = createEvent.paste(input, { clipboardData: { getData: () => "pasted" } });
    fireEvent(input, paste);
    expect(paste.defaultPrevented).toBe(false);
  }
});

test("an empty field gives an alert and the focus on the first empty field, with no request", () => {
  renderIn("en", <LoginForm />);
  fireEvent.click(submit());
  expect(screen.getByRole("alert").textContent).toContain(t.errorEmpty);
  expect(document.activeElement).toBe(email());
  expect(email().getAttribute("aria-invalid")).toBe("true");
  fireEvent.change(email(), { target: { value: "staff@example.org" } });
  fireEvent.click(submit());
  expect(document.activeElement).toBe(password());
  expect(mocks.logIn).not.toHaveBeenCalled();
});
