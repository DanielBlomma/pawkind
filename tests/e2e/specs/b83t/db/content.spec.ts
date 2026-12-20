import { expect } from "@playwright/test";
import { randomBytes } from "node:crypto";

import { stored } from "../../b22t/db";
import { queueItem } from "../../b26/moderator";
import { test } from "../../consoleErrors";
import { moderator, showsOnly } from "../queue";
import { forms, tablesWith } from "../scan";
import { sendToReview } from "../steps";

/** B-83 (#2715, #2844): the API keeps the file name and type, but no file content. */
test("the file content is in no request and in no table, only the name and type are", async ({ page, browser }) => {
  // 24 bytes, a multiple of 3, after a 9-byte start: the base64 of the file also has the base64 of the marker.
  const marker = `B83${randomBytes(8).toString("hex")}NOFILE`.slice(0, 24);
  const file = { name: `${marker}.pdf`, mimeType: "application/pdf", buffer: Buffer.from(`%PDF-1.4\n${marker.repeat(40)}\n%%EOF\n`) };
  const content = forms(`${marker}${marker}`);
  const bodies: string[] = [];
  page.on("request", (request) => bodies.push(request.postDataBuffer()?.toString("latin1") ?? ""));
  const title = `Kiki content ${marker}`;
  // After each save: the revisions in the database so far, and no file content in any table.
  const saved: [number, string | null][] = [];
  const check = (id: string) => {
    const { revisions, status } = stored(id);
    saved.push([revisions.length, status]);
    expect(tablesWith(content)).toEqual([]);
  };
  await sendToReview(page, "en", file, title, check);
  expect(saved).toEqual([[1, "draft"], [2, "draft"], [3, "draft"], [3, "in_review"]]);

  const mod = await moderator(browser, "en");
  await showsOnly(queueItem(mod.page, title), "en", file);
  expect(tablesWith([file.name])).toEqual(expect.arrayContaining(["evidence"]));
  expect(tablesWith(content)).toEqual([]);
  expect(bodies.filter((body) => content.some((text) => body.includes(text)))).toEqual([]);
  expect(mod.errors()).toEqual([]);
});
