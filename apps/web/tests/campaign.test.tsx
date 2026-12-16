import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, expect, test } from "vitest";

import { CampaignNotFound } from "../components/CampaignNotFound";
import { CampaignPage } from "../components/CampaignPage";
import { DonatePage } from "../components/DonatePage";
import { campaigns, findCampaignView } from "../lib/campaigns";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

afterEach(cleanup);

const messages = { en, ms };

function renderIn(locale: "en" | "ms", node: ReactNode) {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {node}
    </NextIntlClientProvider>,
  );
}

const milo = findCampaignView("milo-vaccines")!;

// Testing Library makes each space in the text a normal space, also the no-break space of formatMoney.
test.each([
  {
    locale: "en",
    name: "Vaccines for Milo",
    alt: "A demo drawing of a cat, not a photo of Milo",
    texts: [
      "Milo at Paws Haven KL, Kuala Lumpur",
      "RM 120 raised of RM 500 (24%)",
      "Pays for Milo's first two vaccines and a health check.",
      "A written cost estimate from the shelter's vet clinic (demo)",
      "Paws Haven KL in Kuala Lumpur",
      "The vet did the health check. Milo is ready for his first vaccine.",
      "12 December 2026",
    ],
    headings: ["What the money pays for", "Who verified the need", "The story of Milo", "The shelter", "Latest updates"],
    donate: "Donate to Milo",
  },
  {
    locale: "ms",
    name: "Vaksin untuk Milo",
    alt: "Lukisan demo seekor kucing, bukan foto Milo",
    texts: [
      "RM 120 terkumpul daripada RM 500 (24%)",
      "Membayar dua vaksin pertama dan pemeriksaan kesihatan untuk Milo.",
      "Anggaran kos bertulis daripada klinik veterinar pusat perlindungan (demo)",
      "Doktor veterinar membuat pemeriksaan kesihatan. Milo sedia untuk vaksin pertamanya.",
      "12 Disember 2026",
    ],
    headings: ["Untuk apa wang ini digunakan", "Siapa yang mengesahkan keperluan ini", "Kisah Milo", "Pusat perlindungan", "Berita terkini"],
    donate: "Derma kepada Milo",
  },
] as const)("in $locale, the campaign page shows the money, the purpose, the source, the updates and the Donate link", (c) => {
  renderIn(c.locale, <CampaignPage view={milo} />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([c.name]);
  expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(c.headings);
  expect(screen.queryAllByRole("heading", { level: 3 })).toEqual([]);
  expect(screen.getByRole("img").getAttribute("alt")).toBe(c.alt);
  expect(screen.getByText("Demo")).toBeDefined();
  for (const text of c.texts) expect(screen.getByText(text)).toBeDefined();

  const definitions = [...document.querySelectorAll("dl div")].map((row) => row.textContent?.replace(/\s/g, " "));
  expect(definitions).toEqual(c.locale === "en" ? ["TargetRM 500", "RaisedRM 120"] : ["SasaranRM 500", "TerkumpulRM 120"]);

  const donate = screen.getByRole("link", { name: c.donate });
  expect(donate.getAttribute("href")).toBe(`/${c.locale}/campaigns/milo-vaccines/donate`);
});

test("the updates are newest first, each with a machine-readable date", () => {
  renderIn("en", <CampaignPage view={milo} />);
  const dates = [...document.querySelectorAll(".campaign-updates time")].map((time) => time.getAttribute("datetime"));
  expect(dates).toEqual(["2026-12-12", "2026-12-05"]);
});

test("a campaign without updates says that the shelter has not posted one", () => {
  renderIn("en", <CampaignPage view={findCampaignView("putih-food")!} />);
  expect(screen.getByText("The shelter has not posted an update yet.")).toBeDefined();
  expect(document.querySelector(".campaign-updates")).toBeNull();
});

test("findCampaignView finds each fixture campaign and gives undefined for an unknown id", () => {
  for (const campaign of campaigns) expect(findCampaignView(campaign.id)?.campaign).toBe(campaign);
  expect(findCampaignView("no-such-campaign")).toBeUndefined();
});

test("each campaign has a story and dated updates, newest first, in en and ms", () => {
  for (const campaign of campaigns) {
    expect(campaign.story.en).not.toBe("");
    expect(campaign.story.ms).not.toBe("");
    for (const update of campaign.updates) {
      expect(update.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(update.text.en).not.toBe("");
      expect(update.text.ms).not.toBe("");
    }
    const dates = campaign.updates.map((update) => update.date);
    expect(dates).toEqual([...dates].sort().reverse());
  }
});

test.each([
  ["en", "Campaign not found", "Find a campaign to support"],
  ["ms", "Kempen tidak ditemui", "Cari kempen untuk dibantu"],
] as const)("in %s, the not-found page has one h1 and a link to the browse page", (locale, title, link) => {
  renderIn(locale, <CampaignNotFound />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([title]);
  expect(screen.getByRole("link", { name: link }).getAttribute("href")).toBe(`/${locale}`);
});

test.each([
  ["en", "Donate to Milo", "Simulated", "Back to the campaign"],
  ["ms", "Derma kepada Milo", "Simulasi", "Kembali ke kempen"],
] as const)("in %s, the donate page names the campaign, is marked as simulated and links back", (locale, title, label, back) => {
  renderIn(locale, <DonatePage view={milo} />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(title);
  expect(screen.getByText(label)).toBeDefined();
  expect(screen.getByText(milo.campaign.name[locale])).toBeDefined();
  expect(screen.getByRole("link", { name: back }).getAttribute("href")).toBe(`/${locale}/campaigns/milo-vaccines`);
});
