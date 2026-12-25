import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

import { expect } from "@playwright/test";

import { pdf, photo } from "../../b12t";
import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { expectPhotoSaved } from "../../b180/saved";
import { editorId } from "../../b22t/editor";
import { loggedInMember } from "../../b22t/flow";

const api = new URL("../../../../../services/api", import.meta.url).pathname;
const read = `
import os, sys
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).connect() as c:
    print(c.execute(text("SELECT photo_sha256 FROM campaigns WHERE slug = :s"), {"s": sys.argv[1]}).scalar())
`;

/** B-33: the browser sends the SHA-256 of the step 1 photo file, and the API keeps it with the campaign (project "donations"). */
test("a new campaign of an approved shelter keeps the SHA-256 of its photo file", async ({ page }) => {
  const t = texts.en.NewCampaign;
  const main = page.getByRole("main");
  await loggedInMember(page, "en");
  await main.getByRole("link", { name: t.title }).click();
  const file = await photo(page, 320, 240);
  await main.getByLabel(t.photoLabel).setInputFiles(file);
  await expect(main.getByRole("img", { name: t.photoPreview })).toBeVisible();
  await main.getByRole("button", { name: t.continue }).click();
  await main.getByLabel(t.animalNameLabel).fill("Kiki");
  await main.getByLabel(t.species.cat).check();
  await main.getByLabel(t.careNeedLabel).fill("Leg operation");
  await main.getByLabel(t.targetLabel).fill("1,200");
  await main.getByLabel(t.evidenceLabel).setInputFiles(pdf);
  await main.getByRole("button", { name: t.continue }).click();
  const id = await editorId(page);
  await expectPhotoSaved(page);
  const kept = execFileSync("uv", ["run", "python", "-c", read, id], { cwd: api, encoding: "utf8" }).trim();
  expect(kept).toBe(createHash("sha256").update(file.buffer).digest("hex"));
});
