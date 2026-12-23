import type { Server } from "node:http";

import { expect } from "@playwright/test";

import { downPort, startApiAgain } from "../../b20t/down";
import { consoleErrors, test } from "../../consoleErrors";
import { accountForm, logInDonor } from "../b119/account";
import { donate, emptyAccount, newEmail, password, texts } from "../b119/donor";
import { noAxeIssue } from "./axe";
import { reachEach } from "./reach";

// B-119 K2 and K5 when the API does not answer. Only for the API down run (B20_API_DOWN_PORT), --workers=1.
test.skip(!downPort, "Only for the API down run.");
const stop = (server: Server) => new Promise((done) => (server.closeAllConnections(), server.close(done)));

for (const width of [1280, 390]) {
  test(`${width}: the sign-up gives a clear alert, and My animals of a donor gives the error state`, async ({ page, browser }) => {
    const t = texts.en;
    const server = await startApiAgain();
    const guest = await (await browser.newContext()).newPage();
    const guestErrors = consoleErrors(guest);
    await Promise.all([page, guest].map((one) => one.setViewportSize({ width, height: 900 })));
    await donate(guest);
    await logInDonor(page, await emptyAccount());
    await stop(server);

    const form = accountForm(guest);
    await form.email.fill(newEmail());
    await form.password.fill(password);
    await form.submit.click();
    await expect(form.part.getByRole("alert")).toHaveText(t.Donor.errorUnavailable);
    await noAxeIssue(guest, "the sign-up without the API");
    expect(guestErrors()).toEqual([]);
    await guest.context().close();

    await page.goto("/en/my-animals");
    await expect(page.getByRole("main").getByRole("status")).toHaveText(t.Donor.loadError);
    await noAxeIssue(page, "My animals without the API");
    await reachEach(page);
  });
}
