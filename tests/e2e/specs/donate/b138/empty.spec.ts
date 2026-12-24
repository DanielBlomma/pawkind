import { execFileSync } from "node:child_process";

import { expect } from "@playwright/test";

import { scanStates } from "../../axeStates/run";
import { seedAgain } from "../../b20t/db";
import { test } from "../../consoleErrors";

// B-138: the empty lists and the sent report change the shared data, so they are in the project "donations".
const api = new URL("../../../../../services/api", import.meta.url).pathname;
const hideRescue = `
import os
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
    c.execute(text("UPDATE campaigns SET status = 'draft' WHERE slug = 'lucky-rescue'"))
`;

test.describe.configure({ mode: "serial" });
test.beforeAll(() => execFileSync("uv", ["run", "python", "-c", hideRescue], { cwd: api, stdio: "pipe" }));
// The reset also removes the reports of the test.
test.afterAll(seedAgain);

scanStates([
  {
    name: "a type of help with no campaign",
    path: "",
    act: async (page, t) => {
      const group = page.getByRole("group", { name: t.Browse.causeLabel });
      await group.getByRole("button", { name: new RegExp(t.Causes.rescue) }).click();
      await expect(page.getByRole("main").getByText(t.Browse.noResults)).toBeVisible();
    },
  },
  {
    name: "the sponsor list with no campaign of the type of help",
    path: "/sponsors",
    act: async (page, t) => {
      await page.getByLabel(t.Browse.causeLabel).selectOption("rescue");
      await expect(page.locator(".sponsor-list > li")).toHaveCount(0);
    },
  },
  {
    name: "the report panel after the send",
    path: "/campaigns/milo-vaccines",
    act: async (page, t) => {
      await page.getByText(t.Report.open).click();
      await page.getByRole("radio", { name: t.Moderation.reasons.duplicate }).check();
      await page.getByRole("button", { name: t.Report.send }).click();
      await expect(page.getByText(t.Report.done)).toBeVisible();
    },
  },
]);
