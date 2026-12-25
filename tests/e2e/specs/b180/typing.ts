import { expect, type Page, type Request } from "@playwright/test";

import type { Loc } from "../b12t";
import { expectSeen } from "../b158t/seen";
import { readDemo } from "../demoStore";
import { editor } from "./editor";

const words = {
  en: { title: "Luna sees again", story: "Luna came to us in the rain.", need: "The surgery and the drops." },
  ms: { title: "Luna melihat semula", story: "Luna datang ketika hujan.", need: "Pembedahan dan ubat titis." },
};

/** Types each part key by key. The preview shows the text after half of the keys, and after all keys. */
export async function typeEachPart(page: Page, locale: Loc) {
  const { field, preview } = editor(page, locale);
  for (const part of ["title", "story", "need"] as const) {
    const text = words[locale][part];
    const half = text.slice(0, text.length / 2).trim();
    await field(part).fill("");
    await field(part).pressSequentially(half);
    await expect(preview.getByText(half, { exact: true })).toHaveCount(1);
    await field(part).pressSequentially(text.slice(half.length));
    await expectSeen(preview.getByText(text, { exact: true }));
  }
}

/** Next.js can load the page of a link in the background at each time. This is not a request of the editor. */
function isPrefetch(request: Request, origin: string) {
  const headers = request.headers();
  const inBackground = headers.rsc === "1" && headers["next-router-prefetch"] === "1";
  return request.method() === "GET" && new URL(request.url()).origin === origin && inBackground;
}

/** The typed text shows with no request, no new page and no save. */
export async function typesLive(page: Page, locale: Loc) {
  const before = JSON.stringify(await readDemo(page));
  const url = page.url();
  const requests: string[] = [];
  const origin = new URL(url).origin;
  page.on("request", (request) => {
    if (!isPrefetch(request, origin)) requests.push(request.url());
  });
  await typeEachPart(page, locale);
  expect([page.url(), requests]).toEqual([url, []]);
  expect(JSON.stringify(await readDemo(page))).toBe(before);
}
