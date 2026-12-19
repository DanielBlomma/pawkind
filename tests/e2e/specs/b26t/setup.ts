import { dropCampaign, makeCampaign } from "../b26/db/campaigns";
import { test } from "../consoleErrors";
import { fault } from "./records";

export type Campaign = ReturnType<typeof makeCampaign>;

/** Test campaigns for one spec file: made before its tests. After them: no fault trigger and no records. */
export function campaigns(...statuses: ("in_review" | "published")[]) {
  const made: Campaign[] = [];
  test.beforeAll(() => void made.push(...statuses.map((status) => makeCampaign(status))));
  test.afterAll(() =>
    made.forEach(({ slug }) => {
      fault("campaign", slug, false);
      fault("report", slug, false);
      dropCampaign(slug);
    }),
  );
  return made;
}
