import { cleanup, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { stubFetch } from "../campaign-api/fetchStub";
import { renderIn } from "../helpers/renderIn";
import { member, rows } from "./list";
import { page, props, resetReview } from "./reviewPage";

resetReview();

test("when the API does not answer, a choice of demo campaigns opens, and another choice shows the load error", async () => {
  stubFetch(503);
  renderIn("en", await page.default(props("lucky-rescue,milo-vaccines")));
  expect(rows().slice(0, 3)).toEqual(["Vaccines for Milo – Paws Haven KL", "RM 50", "A safe place for Lucky – Johor Furry Friends"]);
  cleanup();
  const mixed = `milo-vaccines,${member.id}`;
  renderIn("en", await page.default(props(mixed)));
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Sorry, we cannot show this campaign now");
  expect(screen.getByText("Try again").getAttribute("href")).toBe("");
  expect((await page.generateMetadata(props(mixed))).title).toBe("Campaign.loadErrorTitle – Metadata.title");
});
