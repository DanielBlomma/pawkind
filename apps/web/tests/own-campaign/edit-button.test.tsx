import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { OwnCampaignCard } from "../../components/OwnCampaignCard";
import { renderIn } from "../new-campaign/helpers";
import { bobbyDraft, messages } from "./helpers";

afterEach(cleanup);

// B-123: "Edit draft" of an API Draft is a button, as "Write update". Another status keeps the text link.
test.each(["en", "ms"] as const)("in %s, only the Draft card has the button style", (locale) => {
  const t = messages[locale].DraftEditor;
  renderIn(locale, <ul><OwnCampaignCard campaign={bobbyDraft} /></ul>);
  expect(screen.getByRole("link", { name: t.editLink }).className).toBe("pk-button pk-button--secondary");
  cleanup();
  renderIn(locale, <ul><OwnCampaignCard campaign={{ ...bobbyDraft, status: "in_review" }} /></ul>);
  expect(screen.getByRole("link", { name: t.previewLink }).className).toBe("pk-link draft-link");
});
