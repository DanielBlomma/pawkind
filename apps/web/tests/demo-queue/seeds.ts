import type { DemoCampaign, DemoUpdate } from "../../lib/demo/demoTypes";
import { bobby } from "../draft-editor/helpers";
import { seedDemoCampaign, seedDemoUpdate } from "../helpers/demoStore";

export const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "Surgery on his leg" };
export const updateName = "Update for Vaccines for Milo";

/** Puts a campaign and an update that wait for review in the demo store. */
export const sendBobby = (more: Partial<DemoCampaign> = {}) =>
  seedDemoCampaign({ ...bobby, evidenceType: "application/pdf" }, { status: "waiting", parts, locale: "en", ...more });
export const sendMilo = (more: Partial<DemoUpdate> = {}) =>
  seedDemoUpdate({ campaignId: "milo-vaccines", date: "2026-12-17", text: "Milo sleeps well.", locale: "en" }, more);
