import type { Locator, Page } from "@playwright/test";

import { keys } from "./keys";
import { touch } from "./touch";

/** How the journey works the page: only keys, or only taps with touch emulation. */
export interface Input {
  press(target: Locator): Promise<void>;
  pick(radio: Locator): Promise<void>;
  write(field: Locator, text: string): Promise<void>;
  choose(select: Locator, label: string): Promise<void>;
  file(target: Locator, file: { name: string; mimeType: string; buffer: Buffer }): Promise<void>;
}

export const input = (page: Page, useTouch: boolean) => (useTouch ? touch(page) : keys(page));
