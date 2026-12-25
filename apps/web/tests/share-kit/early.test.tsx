import { vi } from "vitest";

const { fetchKit, readyKit } = await vi.hoisted(() => import("./mocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));

import { act } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";

import { DashboardProvider } from "../../components/DashboardContext";
import { ShareKit } from "../../components/shareKit/ShareKit";
import { demoDashboard } from "../../lib/dashboardScope";
import { messages } from "./helpers";

const page = (
  <NextIntlClientProvider locale="en" messages={messages.en}>
    <DashboardProvider value={demoDashboard}>
      <ShareKit id="milo-vaccines" heading="card-milo-vaccines" animal="Milo" picture="A drawing" />
    </DashboardProvider>
  </NextIntlClientProvider>
);

test("a kit that the shelter opened before hydration loads its posts after hydration", async () => {
  fetchKit.mockResolvedValue(readyKit());
  const container = document.createElement("div");
  container.innerHTML = renderToString(page);
  document.body.append(container);
  // The click on the summary of the server HTML: the browser opens the details, and React is not there yet.
  const details = container.querySelector("details")!;
  const toggled = new Promise((done) => details.addEventListener("toggle", done, { once: true }));
  details.open = true;
  await toggled; // The toggle event comes before hydration, so React never gets it.
  await act(async () => void hydrateRoot(container, page));
  expect(fetchKit).toHaveBeenCalledTimes(1);
  expect(container.querySelectorAll(".share-kit-post")).toHaveLength(6);
});
