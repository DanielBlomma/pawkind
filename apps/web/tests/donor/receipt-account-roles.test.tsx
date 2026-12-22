import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { animal, receipt, t } from "./accountSetup";

vi.mock("../../lib/donorActions", () => ({ donorSignUp: vi.fn(), claimReceipt: vi.fn() }));
const { ReceiptAccount } = await import("../../components/donor/ReceiptAccount");
afterEach(cleanup);

test("a donor gets the link to My animals and no form; shelter staff get nothing", () => {
  renderIn("en", <ReceiptAccount role="donor" receipt={receipt} animal={animal} onFollowSaved={vi.fn()} />);
  expect(screen.getByText(t.loggedIn)).toBeTruthy();
  expect(screen.queryByRole("textbox")).toBeNull();
  cleanup();
  const { container } = renderIn("en", <ReceiptAccount role="other" receipt={receipt} animal={animal} onFollowSaved={vi.fn()} />);
  expect(container.innerHTML).toBe("");
});
