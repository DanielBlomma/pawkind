import { shot } from "../b139t/shots";
import { locales } from "../b19/login";
import { test } from "../consoleErrors";
import { setTheme, themes } from "../themes";
import { pushWithKey } from "./keys";
import { openDemo } from "./kit";

const keys = [["square", "Enter"], ["vertical", "Space"]] as const;

// B-143 K4 (tester): only the keyboard. From the summary, Tab goes to the square and then to the vertical button. Enter
// and Space download the file. The focus stays and is visible (keys.ts: 2 px at 3:1 on its real pixels), in each theme.
for (const locale of locales) {
  for (const width of [1280, 390]) {
    test(`k4 keys /${locale} ${width}: the two buttons work, and the focus stays visible`, async ({ page, context }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: 844 });
      const decoder = await context.newPage();
      await page.bringToFront();
      const kit = await openDemo(page, locale);
      for (const theme of themes) {
        await setTheme(page, theme);
        await kit.locator("summary").focus();
        for (const [size, key] of keys) {
          await page.keyboard.press("Tab");
          await pushWithKey({ page, decoder, kit, theme, locale }, size, key);
        }
      }
      if (locale === "ms" && width === 390) await shot(page, "k4", kit);
    });
  }
}
