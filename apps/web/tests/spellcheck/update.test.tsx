import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));

import { cleanup } from "@testing-library/react";
import { afterEach, test } from "vitest";

import { renderForm, texts } from "../campaign-update/form";
import { expectSpellCheck } from "./check";

afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, the text of the progress update has the spell check in the page language", (locale) => {
  renderForm(locale);
  expectSpellCheck(texts(locale).textLabel, locale);
});
