import "./mocks";

import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { fillToReview } from "../new-campaign/flow";
import { messages } from "../new-campaign/helpers";
import { fillStorage } from "./fullStore";
import { resetUnsavedTests } from "./mocks";
import { failFirstSave, openNew, savedText } from "./page";

resetUnsavedTests();
const copies = () => Object.keys(sessionStorage).filter((key) => key.startsWith("pawkind-draft-copy-"));

test("a second unsaved campaign replaces the first, and the text copy of the first goes away", async () => {
  fillStorage();
  await failFirstSave("en");
  const [first] = copies();
  openNew("en");
  await fillToReview(messages.en.NewCampaign);
  await screen.findByText(savedText("en").failed);
  expect(copies()).toHaveLength(1);
  expect(copies()[0]).not.toBe(first);
});
