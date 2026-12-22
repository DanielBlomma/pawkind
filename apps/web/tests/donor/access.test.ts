import { afterEach, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({ account: vi.fn(), animals: vi.fn(), redirect: vi.fn() }));
vi.mock("../../lib/session", () => ({ currentAccount: mocks.account, sessionAccount: mocks.account }));
vi.mock("../../lib/myAnimals", () => ({ fetchMyAnimals: mocks.animals }));
vi.mock("../../i18n/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));
afterEach(() => vi.clearAllMocks());

const { dashboardOf } = await import("../../lib/dashboardOf");
const { sendDonorAway } = await import("../../lib/donorAway");

const donor = { email: "d@x.org", role: "donor", shelter_id: null };
const member = { email: "s@x.org", role: "shelter_member", shelter_id: "paws-haven-kl", shelter_status: "approved" };
const own = Promise.resolve({ dashboard: "own" });

test("a donor gets no shelter dashboard, also not the demo; a visitor keeps the demo", async () => {
  mocks.account.mockResolvedValue(donor);
  expect([await dashboardOf(Promise.resolve({})), await dashboardOf(own)]).toEqual([null, null]);
  mocks.account.mockResolvedValue(null);
  expect((await dashboardOf(Promise.resolve({})))?.api).toBe(false);
  mocks.account.mockResolvedValue(member);
  expect((await dashboardOf(own))?.shelterId).toBe("paws-haven-kl");
});

test("the demo pages send only a donor to My animals", async () => {
  for (const account of [null, member, donor]) {
    mocks.account.mockResolvedValue(account);
    await sendDonorAway("ms");
  }
  expect(mocks.redirect.mock.calls).toEqual([[{ href: "/my-animals", locale: "ms" }]]);
});
