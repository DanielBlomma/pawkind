import { expect, type Page } from "@playwright/test";

import en from "../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../apps/web/messages/ms.json" with { type: "json" };
import { pdfBytes } from "./pdfFile";

/** Shared parts of the tester specs of B-12 (b12t-*.spec.ts). */
export const texts = { en, ms };
export const locales = ["en", "ms"] as const;
export type Loc = (typeof locales)[number];

export const pdf = { name: "vet.pdf", mimeType: "application/pdf", buffer: pdfBytes() };

/** A real PNG drawn by the browser: orange, with a black band at the bottom edge. */
export async function photo(page: Page, width = 300, height = 400) {
  const base64 = await page.evaluate(([w, h]) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#c08040";
    context.fillRect(0, 0, w, h);
    context.fillStyle = "#000";
    context.fillRect(0, h - 20, w, 20);
    return canvas.toDataURL("image/png").split(",")[1];
  }, [width, height]);
  return { name: "luna.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
}

/** Fails the test on a console error or a page error. */
export function noConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  return () => expect(errors).toEqual([]);
}

/** "Step {step} of 3" with the number. */
export const stepText = (locale: Loc, step: number) => texts[locale].NewCampaign.stepCount.replace("{step}", String(step));
