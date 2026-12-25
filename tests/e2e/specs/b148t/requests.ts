import { expect } from "@playwright/test";

import type { Loc } from "../b75/shelter";
import { modelRequests } from "./stub";

const direction = { en: "from English to Bahasa Melayu", ms: "from Bahasa Melayu (Malay) to English" };

/**
 * The model got the translation and the meaning check of each of the three good texts, each time from source to the
 * other language. No part of a complete request has the name of a person.
 */
export function expectRequests(source: Loc) {
  const requests = modelRequests();
  const systems = requests.map((line) => (JSON.parse(line) as { system: string }).system);
  for (const system of systems) expect(system).toContain(direction[source]);
  expect(systems.filter((system) => system.startsWith("You translate"))).toHaveLength(3);
  expect(systems.filter((system) => system.startsWith("You check"))).toHaveLength(3);
  expect(requests.join("\n")).not.toMatch(/Hope|Bunga|Harapan|Flower|Melur|Sofea|\bLim\b/i);
}
