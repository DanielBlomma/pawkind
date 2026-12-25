import { readFileSync } from "node:fs";

import type { Page } from "@playwright/test";
import ts from "typescript";

const root = new URL("../../../../", import.meta.url);
const options = { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext };
const colors = "/__module/packages/design-system/src/themes/darkSection";

/**
 * T1 of B-143 has no button, so no page loads the share image. This gives the TypeScript modules of the app to the
 * browser at /__module/<path without .ts>, so the real browser makes the real image from the source.
 */
export async function serveModules(page: Page) {
  await page.route("**/__module/**", (route) => {
    const path = new URL(route.request().url()).pathname.replace("/__module/", "");
    const source = readFileSync(new URL(`${path}.ts`, root), "utf8").replace("@pawkind/design-system", colors);
    const body = ts.transpileModule(source, { compilerOptions: options }).outputText;
    return route.fulfill({ contentType: "text/javascript", body });
  });
}
