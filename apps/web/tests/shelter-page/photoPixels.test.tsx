import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { ShelterEditor } from "../../components/shelterPage/ShelterEditor";
import { description, field, messages, photo, renderIn, selectFile } from "../new-campaign/helpers";
import { others, pixels } from "./photoAnswers";
import { pageIn, personIn } from "./shelter";

afterEach(() => (cleanup(), vi.unstubAllGlobals()));

const person = { ...personIn("en", false), photo: "/old-person.jpg" };
const places = [
  ["shelterPhoto", "/old-shelter.jpg"],
  ["changePhoto", "/old-person.jpg"],
] as const;

/** A member selects a photo, and the API refuses it with this answer. */
async function refused(locale: "en" | "ms", label: string, answer: () => Response) {
  vi.stubGlobal("fetch", vi.fn(async () => answer()));
  const page = { ...pageIn("en", false, [person]), photo: "/old-shelter.jpg" };
  const { container } = renderIn(locale, <ShelterEditor initial={page} views={[]} demo={false} />);
  await selectFile(label, photo);
  return container;
}

describe.each(["en", "ms"] as const)("%s", (locale) => {
  const t = messages[locale].ShelterEdit;

  test.each(places)("%s: too many pixels has its own message, and the old photo stays", async (label, old) => {
    const container = await refused(locale, t[label], pixels);
    const status = container.querySelector('[role="status"][data-error="true"]');
    expect(status?.textContent).toBe(t.photoPixels);
    expect(description(field(t[label]))).toContain(t.photoPixels);
    expect(container.innerHTML).toContain(old);
    expect(field(t[label]).disabled).toBe(false);
  });

  test.each(places)("%s: each other refusal keeps the present message", async (label) => {
    for (const [cause, answer] of Object.entries(others)) {
      await refused(locale, t[label], answer);
      expect(description(field(t[label])), cause).toContain(t.photoRefused);
      cleanup();
    }
  });
});
