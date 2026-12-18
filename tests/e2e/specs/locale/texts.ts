import type { Page } from "@playwright/test";

import en from "../../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../../apps/web/messages/ms.json" with { type: "json" };

type Messages = { [key: string]: string | Messages };
export const messages = { en, ms } as const;

/** All texts of a message file by key, for example "Browse.title". */
export function texts(file: Messages, prefix = ""): [string, string][] {
  return Object.entries(file).flatMap(([key, value]) =>
    typeof value === "string" ? [[`${prefix}${key}`, value] as [string, string]] : texts(value, `${prefix}${key}.`),
  );
}

/** The roles and the heading levels of the main content, without the text. */
export function structure(page: Page) {
  return page.locator("main").evaluate((main) =>
    [...main.querySelectorAll("h1, h2, h3, ul, li, fieldset, input, select, button, [role=status], [role=alert]")].map(
      (element) => `${element.tagName.toLowerCase()}${element.getAttribute("type") ? `[${element.getAttribute("type")}]` : ""}`,
    ),
  );
}

// The visible text, with the no-break space of the money format as a normal space.
export const visibleText = (page: Page) =>
  page.locator("body").evaluate((body) => (body as HTMLElement).innerText.replace(/ /g, " ").replace(/\s+/g, " "));
export const normal = (text: string) => text.replace(/ /g, " ");

export type Result = Record<string, { structure: string[]; text: string }>;
