import type { Page } from "@playwright/test";

/** The names of the files that the page downloads from now on. */
export function filesOf(page: Page) {
  const files: string[] = [];
  page.on("download", (file) => files.push(file.suggestedFilename()));
  return files;
}
