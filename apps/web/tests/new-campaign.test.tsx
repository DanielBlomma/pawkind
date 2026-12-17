import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { formatMoney } from "../lib/money";
import {
  checkFacts,
  newCampaignsKey,
  parseNewCampaigns,
  saveNewCampaign,
  targetLimits,
  type FactsInput,
} from "../lib/newCampaign";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

// The router of next-intl uses the router of Next.js, which a unit test does not have.
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => router,
}));
// jsdom has no canvas, so the small copy of the photo is a fixed data URL.
const photoUrl = "data:image/jpeg;base64,AAAA";
const decode = vi.hoisted(() => ({ photo: (file: File): Promise<string> => Promise.resolve(file && "data:image/jpeg;base64,AAAA") }));
vi.mock("../lib/newCampaign", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/newCampaign")>()),
  photoDataUrl: (file: File) => decode.photo(file),
}));

const { NewCampaignForm } = await import("../components/NewCampaignForm");
const { NewCampaignCards } = await import("../components/NewCampaignCards");

const decodeNow = decode.photo;

beforeEach(() => {
  decode.photo = decodeNow;
  router.push.mockClear();
  sessionStorage.clear();
});
afterEach(cleanup);

const messages = { en, ms };
const pdf = new File(["%PDF-1.4"], "estimate.pdf", { type: "application/pdf" });
const photo = new File(["photo"], "bobby.jpg", { type: "image/jpeg" });
const valid: FactsInput = { animalName: "Bobby", species: "dog", age: "", careNeed: "Surgery", target: "500", evidence: pdf };

test("the funding target is RM 50 to RM 50,000", () => {
  expect(targetLimits).toEqual({ min: 50, max: 50_000 });
  expect(checkFacts({ ...valid, target: "49.99" }).target).toBe("min");
  expect(checkFacts({ ...valid, target: "50" }).target).toBeUndefined();
  expect(checkFacts({ ...valid, target: "50000" }).target).toBeUndefined();
  expect(checkFacts({ ...valid, target: "50,000" }).target).toBeUndefined();
  expect(checkFacts({ ...valid, target: "50000.01" }).target).toBe("max");
});

test("all facts except the age are required, and the evidence is one photo or PDF", () => {
  expect(checkFacts(valid)).toEqual({});
  expect(checkFacts({ animalName: " ", species: "", age: "", careNeed: "", target: "", evidence: null })).toEqual({
    animalName: "required",
    species: "required",
    careNeed: "required",
    target: "required",
    evidence: "required",
  });
  expect(checkFacts({ ...valid, evidence: photo })).toEqual({});
  expect(checkFacts({ ...valid, evidence: new File(["x"], "notes.txt", { type: "text/plain" }) }).evidence).toBe("type");
});

test("a saved campaign is first in the list of the tab, and text that is not a list gives no campaigns", () => {
  const first = saveNewCampaign({ ...valid, species: "dog", target: 500, evidenceName: "estimate.pdf", photo: photoUrl });
  const second = saveNewCampaign({ ...valid, animalName: "Comel", species: "cat", target: 80, evidenceName: "a.pdf", photo: photoUrl });
  expect(parseNewCampaigns(sessionStorage.getItem(newCampaignsKey)).map((item) => item.id)).toEqual([second.id, first.id]);
  expect(parseNewCampaigns("{")).toEqual([]);
  expect(parseNewCampaigns('{"a":1}')).toEqual([]);
  expect(parseNewCampaigns('[{"id":"x"}]')).toEqual([]);
});

function renderIn(locale: "en" | "ms", node: React.ReactNode) {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {node}
    </NextIntlClientProvider>,
  );
}

/** The text that a screen reader says as the description of an element: the texts of its aria-describedby ids. */
function description(element: HTMLElement): string {
  const ids = element.getAttribute("aria-describedby")?.split(" ") ?? [];
  return ids.map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
}

async function selectFile(label: string, file: File) {
  await act(async () => {
    fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } });
  });
}

test.each(["en", "ms"] as const)("in %s, the 3 steps show Step X of 3, errors at the fields, keep the data on Back and save a Draft", async (locale) => {
  const t = messages[locale].NewCampaign;
  renderIn(locale, <NewCampaignForm />);
  const heading = () => screen.getByRole("heading", { level: 1 });

  // Step 1: Continue without a photo gives an error that the summary (role alert) and the field give.
  expect(heading().textContent).toContain(t.stepCount.replace("{step}", "1"));
  fireEvent.click(screen.getByRole("button", { name: t.continue }));
  expect(screen.getByRole("alert").textContent).toContain(t.errors.photoRequired);
  expect(description(screen.getByLabelText(t.photoLabel))).toContain(t.errors.photoRequired);
  expect(screen.getByLabelText(t.photoLabel).getAttribute("aria-invalid")).toBe("true");

  await selectFile(t.photoLabel, photo);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("img", { name: t.photoPreview }).getAttribute("src")).toBe(photoUrl);
  fireEvent.click(screen.getByRole("button", { name: t.continue }));

  // Step 2: each required field gives its error, and the age does not.
  expect(heading().textContent).toContain(t.stepCount.replace("{step}", "2"));
  expect(document.activeElement).toBe(heading());
  fireEvent.click(screen.getByRole("button", { name: t.continue }));
  const summary = screen.getByRole("alert");
  for (const text of [t.errors.animalNameRequired, t.errors.speciesRequired, t.errors.careNeedRequired, t.errors.target.required, t.errors.evidence.required]) {
    expect(within(summary).getByRole("link", { name: text })).toBeTruthy();
  }
  expect(within(summary).getAllByRole("link")).toHaveLength(5);
  expect(description(screen.getByLabelText(t.animalNameLabel))).toContain(t.errors.animalNameRequired);
  expect(description(screen.getByRole("group", { name: t.speciesLegend }))).toContain(t.errors.speciesRequired);
  expect(description(screen.getByLabelText(t.evidenceLabel))).toContain(t.errors.evidence.required);

  const limits = { min: formatMoney(50, locale), max: formatMoney(50_000, locale) };
  expect(description(screen.getByLabelText(t.targetLabel))).toContain(
    t.targetHint.replace("{min}", limits.min).replace("{max}", limits.max),
  );
  fireEvent.change(screen.getByLabelText(t.targetLabel), { target: { value: "49.99" } });
  fireEvent.click(screen.getByRole("button", { name: t.continue }));
  expect(description(screen.getByLabelText(t.targetLabel))).toContain(
    t.errors.target.min.replace("{min}", limits.min).replace("{max}", limits.max),
  );

  fireEvent.change(screen.getByLabelText(t.animalNameLabel), { target: { value: "Bobby" } });
  fireEvent.click(screen.getByLabelText(t.species.dog));
  fireEvent.change(screen.getByLabelText(t.careNeedLabel), { target: { value: "Surgery on a broken leg" } });
  fireEvent.change(screen.getByLabelText(t.targetLabel), { target: { value: "1,500" } });
  await selectFile(t.evidenceLabel, pdf);

  // Back to step 1 and forward again keeps the photo and all facts, also the evidence file.
  fireEvent.click(screen.getByRole("button", { name: t.back }));
  expect(heading().textContent).toContain(t.stepCount.replace("{step}", "1"));
  expect(screen.getByRole("img", { name: t.photoPreview }).getAttribute("src")).toBe(photoUrl);
  expect(screen.getByText(t.selectedFile.replace("{name}", "bobby.jpg"))).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: t.continue }));
  expect((screen.getByLabelText(t.animalNameLabel) as HTMLInputElement).value).toBe("Bobby");
  expect((screen.getByLabelText(t.species.dog) as HTMLInputElement).checked).toBe(true);
  expect((screen.getByLabelText(t.targetLabel) as HTMLInputElement).value).toBe("1,500");
  expect(screen.getByText(t.selectedFile.replace("{name}", "estimate.pdf"))).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: t.continue }));

  // Step 3: the photo and all facts, "Not provided" for the empty age.
  expect(heading().textContent).toContain(t.stepCount.replace("{step}", "3"));
  expect(screen.getByRole("img", { name: t.photoAlt.replace("{animal}", "Bobby") }).getAttribute("src")).toBe(photoUrl);
  expect(Array.from(document.querySelectorAll("dd"), (dd) => dd.textContent)).toEqual([
    "Bobby",
    t.species.dog,
    t.notProvided,
    "Surgery on a broken leg",
    formatMoney(1500, locale),
    "estimate.pdf",
  ]);
  fireEvent.click(screen.getByRole("button", { name: t.save }));
  expect(router.push).toHaveBeenCalledWith(`/${locale}/shelters`);
  const [saved] = parseNewCampaigns(sessionStorage.getItem(newCampaignsKey));
  expect(saved).toMatchObject({ animalName: "Bobby", species: "dog", age: "", target: 1500, evidenceName: "estimate.pdf", photo: photoUrl });
  expect(JSON.stringify(saved)).not.toContain("%PDF");

  // The dashboard shows the new campaign with the status Draft as text.
  cleanup();
  renderIn(locale, <ul>{<NewCampaignCards />}</ul>);
  const card = screen.getByRole("listitem");
  expect(within(card).getByRole("heading", { level: 3 }).textContent).toContain(t.campaignName.replace("{animal}", "Bobby"));
  expect(within(card).getByText(messages[locale].Shelter.status.draft)).toBeTruthy();
});

test("a file that is not a photo gives an error in step 1, and a failed save shows an alert", async () => {
  const t = en.NewCampaign;
  renderIn("en", <NewCampaignForm />);
  await selectFile(t.photoLabel, new File(["x"], "notes.txt", { type: "text/plain" }));
  expect(screen.getByRole("alert").textContent).toContain(t.errors.photoType);
  fireEvent.click(screen.getByRole("button", { name: t.continue }));
  expect(description(screen.getByLabelText(t.photoLabel))).toContain(t.errors.photoType);

  await selectFile(t.photoLabel, photo);
  fireEvent.click(screen.getByRole("button", { name: t.continue }));
  fireEvent.change(screen.getByLabelText(t.animalNameLabel), { target: { value: "Bobby" } });
  fireEvent.click(screen.getByLabelText(t.species.other));
  fireEvent.change(screen.getByLabelText(t.careNeedLabel), { target: { value: "Food" } });
  fireEvent.change(screen.getByLabelText(t.targetLabel), { target: { value: "50" } });
  await selectFile(t.evidenceLabel, pdf);
  fireEvent.click(screen.getByRole("button", { name: t.continue }));

  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  fireEvent.click(screen.getByRole("button", { name: t.save }));
  setItem.mockRestore();
  expect(screen.getByRole("alert").textContent).toContain(t.saveError);
  expect(router.push).not.toHaveBeenCalled();

  // A second Save after the failed save works and makes one Draft.
  fireEvent.click(screen.getByRole("button", { name: t.save }));
  expect(parseNewCampaigns(sessionStorage.getItem(newCampaignsKey))).toHaveLength(1);
  expect(router.push).toHaveBeenCalledTimes(1);
});

/** Fills all steps with valid data and goes to step 3. */
async function fillToReview(t: typeof en.NewCampaign) {
  await selectFile(t.photoLabel, photo);
  fireEvent.click(screen.getByRole("button", { name: t.continue }));
  fireEvent.change(screen.getByLabelText(t.animalNameLabel), { target: { value: "Luna" } });
  fireEvent.click(screen.getByLabelText(t.species.cat));
  fireEvent.change(screen.getByLabelText(t.careNeedLabel), { target: { value: "Vaccines" } });
  fireEvent.change(screen.getByLabelText(t.targetLabel), { target: { value: "120" } });
  await selectFile(t.evidenceLabel, pdf);
  fireEvent.click(screen.getByRole("button", { name: t.continue }));
}

test("two fast submits of Save make one Draft, and Save is disabled after the first", async () => {
  const t = en.NewCampaign;
  renderIn("en", <NewCampaignForm />);
  await fillToReview(t);
  const save = screen.getByRole("button", { name: t.save }) as HTMLButtonElement;
  const form = save.closest("form")!;
  // Two submits in the same task, before React renders again, as a double click or two fast Enter presses.
  act(() => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  expect(parseNewCampaigns(sessionStorage.getItem(newCampaignsKey))).toHaveLength(1);
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(save.disabled).toBe(true);
});

test("evidence that is not a photo or a PDF shows only its error, not the kept-file text", async () => {
  const t = en.NewCampaign;
  renderIn("en", <NewCampaignForm />);
  await fillToReview(t);
  fireEvent.click(screen.getByRole("button", { name: t.back }));
  await selectFile(t.evidenceLabel, new File(["x"], "notes.txt", { type: "text/plain" }));
  expect(screen.queryByText(t.selectedFile.replace("{name}", "notes.txt"))).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: t.continue }));
  expect(description(screen.getByLabelText(t.evidenceLabel))).toContain(t.errors.evidence.type);
  expect(description(screen.getByLabelText(t.evidenceLabel))).not.toContain("notes.txt");
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(t.stepCount.replace("{step}", "2"));
});

/** A photo read that the test ends itself, so that the test can set the sequence of two reads. */
function slowReads() {
  const reads: { file: File; resolve: (url: string) => void; reject: () => void }[] = [];
  decode.photo = (file) => new Promise((resolve, reject) => reads.push({ file, resolve, reject: () => reject(new Error("bad")) }));
  return reads;
}

test("only the last selected photo counts, also when an earlier photo is read later", async () => {
  const t = en.NewCampaign;
  const reads = slowReads();
  renderIn("en", <NewCampaignForm />);
  await selectFile(t.photoLabel, new File(["a"], "first.jpg", { type: "image/jpeg" }));
  await selectFile(t.photoLabel, new File(["b"], "second.jpg", { type: "image/jpeg" }));
  await act(async () => reads[1].resolve("data:image/jpeg;base64,SECOND"));
  await act(async () => reads[0].resolve("data:image/jpeg;base64,FIRST"));
  expect(screen.getByRole("img", { name: t.photoPreview }).getAttribute("src")).toBe("data:image/jpeg;base64,SECOND");
  expect(screen.getByText(t.selectedFile.replace("{name}", "second.jpg"))).toBeTruthy();
});

test("Continue waits for the read of a new photo, and a failed read stays on step 1 with an error", async () => {
  const t = en.NewCampaign;
  const reads = slowReads();
  renderIn("en", <NewCampaignForm />);
  await selectFile(t.photoLabel, new File(["a"], "first.jpg", { type: "image/jpeg" }));
  await act(async () => reads[0].resolve(photoUrl));
  await selectFile(t.photoLabel, new File(["b"], "broken.jpg", { type: "image/jpeg" }));
  const next = screen.getByRole("button", { name: t.continue }) as HTMLButtonElement;
  expect(next.disabled).toBe(true);
  fireEvent.submit(next.closest("form")!);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(t.stepCount.replace("{step}", "1"));
  await act(async () => reads[1].reject());
  expect(next.disabled).toBe(false);
  expect(screen.queryByRole("img", { name: t.photoPreview })).toBeNull();
  fireEvent.click(next);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(t.stepCount.replace("{step}", "1"));
  expect(description(screen.getByLabelText(t.photoLabel))).toContain(t.errors.photoType);
});
