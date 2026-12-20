import { vi } from "vitest";

/** The mocks of the AI draft tests. Each test file calls vi.mock with these (B-28). */
export const mocks = { push: vi.fn(), save: vi.fn(), publish: vi.fn(), start: vi.fn(), fetch: vi.fn() };

export const aiParts = {
  title: "Bobby needs your help: Surgery on a broken leg",
  story: "Meet Bobby, a dog. Age: 3 years.",
  need: "With RM 1,500, we can pay for: Surgery on a broken leg",
};
