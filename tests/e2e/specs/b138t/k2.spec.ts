import { expectNoSeriousIssueInEachTheme, setWidth, widths } from "../axeStates/scan";
import { expectSeen } from "../axeStates/seen";
import { test } from "../consoleErrors";
import { messages } from "../locale/texts";
import { applyTheme, themes } from "../themes";

const bevis = new URL("../../../../.orkestern/bevis/", import.meta.url).pathname;

// B-138 T3 criterion 2: the not-found page of an unknown address, a state that the check of T1 and T2 did not scan.
// The temporary fault M2 removed the text of its link; the wider check then fails with link-name.
test.use({ document404: true });

for (const width of widths) {
  test(`k2 ${width} px: the not-found page and its link have no serious axe issue, with the pictures`, async ({ page }) => {
    const t = messages.en;
    await setWidth(page, width);
    await page.goto("/en/no-such-page");
    await expectSeen(page.locator("main h1").getByText(t.NotFound.title));
    await expectSeen(page.getByRole("main").getByRole("link", { name: t.NotFound.link }));
    await page.waitForLoadState("networkidle");
    await expectNoSeriousIssueInEachTheme(page);
    await applyTheme(page, themes[0]);
    await page.screenshot({ path: `${bevis}k2-${width}.png`, fullPage: true });
  });
}
