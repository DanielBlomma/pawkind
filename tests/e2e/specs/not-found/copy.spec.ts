import { expect, test } from "@playwright/test";

import { en, ms } from "./messages";

// The tester's checks (plan-b41 T2): each text of the 404 page is a message of the language of its lang.
// A text that is the same in both message files passes that check, so the 404 texts must have a translation.
test("each Malay 404 text is not a copy of the English text", () => {
  for (const key of ["title", "text", "link"] as const) expect(ms.NotFound[key], key).not.toBe(en.NotFound[key]);
});
