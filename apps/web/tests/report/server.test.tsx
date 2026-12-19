import { NextIntlClientProvider } from "next-intl";
import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";

import { ReportCampaign } from "../../components/report/ReportCampaign";
import en from "../../messages/en.json";
import { controls } from "./helpers";

test("in the server HTML, each control of the report form is disabled (#2413)", () => {
  const report = <ReportCampaign campaignId="milo-vaccines" />;
  const html = renderToString(
    <NextIntlClientProvider locale="en" messages={en}>
      {report}
    </NextIntlClientProvider>,
  );
  document.body.innerHTML = html;
  expect(controls()).toEqual([true, true, true, true, true, true]);
});
