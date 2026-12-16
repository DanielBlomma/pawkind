import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import HomePage from "../app/page";

test("the home page shows the PawKind heading", () => {
  render(<HomePage />);

  expect(screen.getByRole("heading", { level: 1, name: "PawKind" })).toBeDefined();
});
