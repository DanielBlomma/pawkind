import { afterEach, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({ account: vi.fn(), animals: vi.fn(), redirect: vi.fn() }));
vi.mock("../../lib/session", () => ({ currentAccount: mocks.account, sessionAccount: mocks.account }));
vi.mock("../../lib/myAnimals", () => ({ fetchMyAnimals: mocks.animals }));
vi.mock("../../i18n/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));
afterEach(() => vi.clearAllMocks());

const { receiptLogin } = await import("../../lib/receiptLogin");
const { default: MyAnimalsPage } = await import("../../app/[locale]/my-animals/page");

const donor = { email: "d@x.org", role: "donor", shelter_id: null };
const member = { email: "s@x.org", role: "shelter_member", shelter_id: "paws-haven-kl", shelter_status: "approved" };

test("the receipt knows the role, and the follow of the campaign in the account of a donor", async () => {
  const campaigns = [{ id: "milo-vaccines", followed: true }, { id: "bella-leg-surgery", followed: false }];
  mocks.animals.mockResolvedValue({ donations: [], campaigns });
  const roles = [];
  for (const account of [null, "unavailable", member, donor]) {
    mocks.account.mockResolvedValue(account);
    roles.push(await receiptLogin("milo-vaccines"));
  }
  expect(roles.map((login) => login.role)).toEqual(["none", "none", "other", "donor"]);
  expect([roles[3].followed, (await receiptLogin("bella-leg-surgery")).followed]).toEqual([true, false]);
  mocks.animals.mockResolvedValue(null);
  expect(await receiptLogin("milo-vaccines")).toEqual({ role: "donor", followed: null });
});

test("My animals sends shelter staff to For shelters and reads no donor data", async () => {
  mocks.account.mockResolvedValue(member);
  await MyAnimalsPage({ params: Promise.resolve({ locale: "en" }) });
  expect(mocks.redirect.mock.calls).toEqual([[{ href: "/shelters", locale: "en" }]]);
  expect(mocks.animals).not.toHaveBeenCalled();
});
