import { expect, test } from "vitest";

import { checkParts, draftTextMax } from "../../lib/draftParts";

const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "Surgery" };

test("a part must have text and a maximum of 1,000 characters", () => {
  expect(draftTextMax).toBe(1000);
  expect(checkParts(parts)).toEqual({});
  expect(checkParts({ ...parts, story: "x".repeat(1000) })).toEqual({});
  expect(checkParts({ title: " ", story: "x".repeat(1001), need: "" })).toEqual({ title: "required", story: "tooLong", need: "required" });
});
