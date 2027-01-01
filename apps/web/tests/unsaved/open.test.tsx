import "./mocks";

import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { resetDemo } from "../../lib/demo/demoStore";
import { field, heading, messages, stepText } from "../new-campaign/helpers";
import { fillStorage } from "./fullStore";
import { resetUnsavedTests } from "./mocks";
import { failFirstSave, openAddress, openNew, story } from "./page";

resetUnsavedTests();
const { NewCampaign: t, DraftEditor: d } = messages.en;
const step = () => [1, 2, 3].find((number) => heading()?.includes(stepText(t, number)));

test("the link for a new campaign opens an empty step 1, and Back of the browser opens step 3", async () => {
  fillStorage();
  await failFirstSave("en");
  const draft = location.pathname;
  openNew("en");
  expect(step()).toBe(1);
  expect(document.querySelectorAll("img")).toHaveLength(0);
  openAddress("en", draft);
  expect(field(d.parts.story).value).toBe(story);
});

test("Reset demo removes the unsaved campaign of the tab", async () => {
  fillStorage();
  await failFirstSave("en");
  await resetDemo();
  expect(Object.keys(sessionStorage)).toEqual([]);
  openAddress("en");
  expect(screen.getByText(d.notFoundTitle)).toBeTruthy();
});

test("when the tab storage is full too, the page shows the error and keeps its address", async () => {
  fillStorage(true);
  await failFirstSave("en");
  expect(field(d.parts.story).value).toBe(story);
  expect(location.pathname).toBe("/en/shelters/new");
  openAddress("en");
  expect(step()).toBe(1);
});
