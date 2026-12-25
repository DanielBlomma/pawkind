import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, type Mock } from "vitest";

import { photoUrl } from "./helpers";

export interface Mocks {
  push: Mock;
  read: Mock<(file: File) => Promise<string>>;
}

/**
 * Resets the mocks before each test. Each test file must call vi.hoisted and vi.mock itself, because Vitest hoists them
 * only in the test file: the router of next-intl needs the Next.js router, and jsdom has no canvas for the photo read.
 */
export function resetMocks(mocks: Mocks) {
  beforeEach(() => {
    mocks.push.mockClear();
    mocks.read.mockReset().mockResolvedValue(photoUrl);
    sessionStorage.clear();
    localStorage.clear();
  });
  afterEach(cleanup);
}
