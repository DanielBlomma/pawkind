import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), logIn: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/login", () => ({ logIn: mocks.logIn }));

import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { LoginForm } from "../../components/login/LoginForm";
import { renderIn } from "../new-campaign/helpers";
import { email, password, submit, t } from "./helpers";

afterEach(cleanup);

async function send() {
  fireEvent.change(email(), { target: { value: "staff@example.org" } });
  fireEvent.change(password(), { target: { value: "a password" } });
  await act(async () => fireEvent.click(submit()));
}

test("a failed request gives the unavailable alert, and the next try sends a new request", async () => {
  mocks.logIn.mockReset().mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce({ ok: true });
  renderIn("en", <LoginForm />);
  await send();
  expect(screen.getByRole("alert").textContent).toContain(t.errorUnavailable);
  expect(submit().textContent).toBe(t.submit);
  await send();
  expect(mocks.logIn).toHaveBeenCalledTimes(2);
  expect(mocks.replace).toHaveBeenCalledWith("/en/shelters");
});
