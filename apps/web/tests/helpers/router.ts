import { vi } from "vitest";

/** The Next.js router as a mock for each unit test (vitest.config.ts), because a unit test has no app router. */
export const router = { push: vi.fn(), refresh: vi.fn() };

vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => router }));
