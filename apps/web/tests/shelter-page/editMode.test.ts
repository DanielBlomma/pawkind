import { expect, test } from "vitest";

import type { Account } from "../../lib/account";
import { editMode } from "../../lib/shelterPage/editMode";

const member = (shelter: string, status: Account["shelter_status"] = "approved"): Account => ({
  email: "a@example.org",
  role: "shelter_member",
  shelter_id: shelter,
  shelter_name: shelter,
  shelter_status: status,
  shelter_reason: null,
  shelter_place: null,
});
const donor: Account = { ...member("x"), role: "donor", shelter_id: null, shelter_status: null };

test("only a member of the approved shelter edits in the API", () => {
  expect(editMode("1", "johor-furry-friends", member("johor-furry-friends"))).toBe("api");
  expect(editMode("1", "johor-furry-friends", member("selangor-stray-care"))).toBeNull();
  expect(editMode("1", "johor-furry-friends", member("johor-furry-friends", "waiting_for_review"))).toBeNull();
  expect(editMode("1", "johor-furry-friends", null)).toBeNull();
  expect(editMode(["1", "1"], "johor-furry-friends", member("johor-furry-friends"))).toBeNull();
});

test("the demo edit mode is only for the demo shelter, and not for a donor", () => {
  expect(editMode("demo", "paws-haven-kl", null)).toBe("demo");
  expect(editMode("demo", "paws-haven-kl", member("selangor-stray-care"))).toBe("demo");
  expect(editMode("demo", "paws-haven-kl", donor)).toBeNull();
  expect(editMode("demo", "selangor-stray-care", null)).toBeNull();
});
