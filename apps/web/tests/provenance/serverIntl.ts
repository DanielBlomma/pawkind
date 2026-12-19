import { createTranslator } from "next-intl";
import { vi } from "vitest";

import en from "../../messages/en.json";

/** A mock of next-intl/server for a server component in a unit test, with the English messages. */
export const serverIntl = {
  setRequestLocale: vi.fn(),
  getTranslations: async (namespace?: "Provenance") => createTranslator({ locale: "en", messages: en, namespace }),
};
