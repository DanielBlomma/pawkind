import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { PersonEditor } from "../../components/shelterPage/PersonEditor";
import type { PageStore } from "../../lib/shelterPage/store";
import { messages, renderIn } from "../new-campaign/helpers";
import { later } from "./later";

afterEach(cleanup);

const person = { id: "p1", key: "p1", name: "Aina", role: "Nurse", text: "", photo: null, consent: true, demo: false, locale: null, translation: null };
const text = messages.en.ShelterEdit;

// Buddy finding: an upload that ends after a refused consent withdrawal must not show Saved over that error.
test("a photo upload keeps its own status, and the consent error stays", async () => {
  const upload = later({ ok: { photo: "/new.jpg" } });
  const store = {
    personPhoto: vi.fn(() => upload.promise),
    savePerson: vi.fn(async () => ({ error: "unavailable" as const })),
  } as unknown as PageStore;
  const { container } = renderIn("en", <PersonEditor person={person} store={store} update={() => true} onRemoved={() => {}} />);
  const file = container.querySelector<HTMLInputElement>('input[type="file"]')!;
  fireEvent.change(file, { target: { files: [new File(["x"], "a.jpg", { type: "image/jpeg" })] } });
  fireEvent.click(screen.getByRole("checkbox"));
  const cardStatus = container.querySelector("#person-p1-status")!;
  await vi.waitFor(() => expect(cardStatus.textContent).toBe(text.unavailable));
  await act(async () => upload.answer());
  expect(container.querySelector("#person-p1-photo-status")?.textContent).toBe(text.saved);
  expect(cardStatus.textContent).toBe(text.unavailable);
  expect(screen.getByRole<HTMLInputElement>("checkbox").checked).toBe(false);
});
