import { vi } from "vitest";

/** The mocks of the API tests. Each test file calls vi.mock with these. */
export const mocks = { push: vi.fn(), save: vi.fn(), start: vi.fn(), fetch: vi.fn() };
