import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, test } from "vitest";

import { CampaignProgress } from "../components/CampaignProgress";
import { findCampaignView } from "../lib/campaigns";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

afterEach(cleanup);

// B-8 K1: no demo campaign has more than its target, so this test renders the real component with such a campaign.
// Testing Library makes the no-break space of formatMoney a normal space.
test.each([
  { locale: "en", messages: en, text: "RM 450 raised of RM 400 (113%)" },
  { locale: "ms", messages: ms, text: "RM 450 terkumpul daripada RM 400 (113%)" },
])("a campaign over its target shows the true progress as text and a full bar ($locale)", ({ locale, messages, text }) => {
  const campaign = { ...findCampaignView("coco-food")!.campaign, target: 400, raised: 450 };
  const { container } = render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <CampaignProgress campaign={campaign} />
    </NextIntlClientProvider>,
  );
  expect(screen.getByText(text)).toBeTruthy();
  const bar = container.querySelector(".campaign-bar")!;
  expect(bar.getAttribute("aria-hidden")).toBe("true");
  expect((bar.firstElementChild as HTMLElement).style.width).toBe("100%");
});
