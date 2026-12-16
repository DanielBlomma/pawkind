import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { SponsorPage } from "../components/SponsorPage";
import { FollowButton } from "../components/FollowButton";
import { findCampaignView } from "../lib/campaigns";
import { followsKey, isFollowing, parseFollows, toggleFollow } from "../lib/follows";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const messages = { en, ms };

function renderIn(locale: "en" | "ms", node: ReactNode) {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {node}
    </NextIntlClientProvider>,
  );
}

test.each([null, "", "not json", "{}", "42", '"milo"'])("stored text %j gives no followed animals", (stored) => {
  expect(parseFollows(stored)).toEqual([]);
});

test("parseFollows keeps only the text ids", () => {
  expect(parseFollows('["milo", 3, null, "bella"]')).toEqual(["milo", "bella"]);
});

test("toggleFollow starts and stops the follow of each animal separately, and keeps only the animal ids", () => {
  toggleFollow("milo");
  toggleFollow("bella");
  expect(localStorage.getItem(followsKey)).toBe('["milo","bella"]');
  toggleFollow("milo");
  expect(localStorage.getItem(followsKey)).toBe('["bella"]');
  expect(isFollowing(localStorage.getItem(followsKey), "milo")).toBe(false);
  expect(isFollowing(localStorage.getItem(followsKey), "bella")).toBe(true);
});

test("toggleFollow replaces invalid stored data", () => {
  localStorage.setItem(followsKey, "not json");
  toggleFollow("milo");
  expect(localStorage.getItem(followsKey)).toBe('["milo"]');
});

test.each([
  ["en", "Follow this animal", "Following this animal", "You follow Milo in this browser. Push the button again to stop."],
  ["ms", "Ikuti haiwan ini", "Sedang mengikuti haiwan ini", "Anda mengikuti Milo dalam pelayar ini. Tekan butang sekali lagi untuk berhenti."],
] as const)("in %s, the Follow button toggles with aria-pressed, a new label and a status text", (locale, follow, following, status) => {
  renderIn(locale, <FollowButton animalId="milo" animal="Milo" />);
  const button = screen.getByRole("button", { name: follow });
  expect(button.getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByRole("status").textContent).toBe("");

  fireEvent.click(button);
  expect(button.getAttribute("aria-pressed")).toBe("true");
  expect(button.textContent).toBe(`✓ ${following}`);
  expect(screen.getByRole("status").textContent).toBe(status);
  expect(parseFollows(localStorage.getItem(followsKey))).toEqual(["milo"]);

  fireEvent.click(button);
  expect(button.getAttribute("aria-pressed")).toBe("false");
  expect(button.textContent).toBe(follow);
  expect(screen.getByRole("status").textContent).toBe("");
  expect(parseFollows(localStorage.getItem(followsKey))).toEqual([]);
});

test("the Follow button of one animal does not show the follow of another animal", () => {
  localStorage.setItem(followsKey, '["bella"]');
  renderIn("en", <FollowButton animalId="milo" animal="Milo" />);
  expect(screen.getByRole("button").getAttribute("aria-pressed")).toBe("false");
});

test("when the browser does not allow the storage, an alert shows and the button stays not pressed", () => {
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  renderIn("en", <FollowButton animalId="milo" animal="Milo" />);
  const button = screen.getByRole("button", { name: "Follow this animal" });
  fireEvent.click(button);
  expect(screen.getByRole("alert").textContent).toBe(en.Donate.followError);
  expect(button.getAttribute("aria-pressed")).toBe("false");

  setItem.mockRestore();
  fireEvent.click(button);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(button.getAttribute("aria-pressed")).toBe("true");
});

test.each([
  ["en", "Sponsor Milo", "Monthly sponsorship comes in a later version of the demo. This page takes no money.", "Back to the campaign"],
  ["ms", "Taja Milo", "Tajaan bulanan akan datang dalam versi demo yang akan datang. Halaman ini tidak mengambil wang.", "Kembali ke kempen"],
] as const)("in %s, the sponsor page explains that sponsorship comes later, with no form, and links back", (locale, title, later, back) => {
  const { container } = renderIn(locale, <SponsorPage view={findCampaignView("milo-vaccines")!} />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([title]);
  expect(screen.getByText(later)).toBeDefined();
  expect(screen.getByRole("link", { name: back }).getAttribute("href")).toBe(`/${locale}/campaigns/milo-vaccines`);
  expect(container.querySelectorAll("form, input, select, textarea, button")).toHaveLength(0);
});
