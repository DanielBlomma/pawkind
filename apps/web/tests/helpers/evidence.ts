import { vi } from "vitest";

// The draft page asks the API for the evidence file when it opens (B-156). In a unit test, the API has the file. A test of
// the evidence uses the real module: vi.unmock("../../lib/ownEvidence").
vi.mock("../../lib/ownEvidence", async (original) => ({ ...(await original<object>()), evidenceStatus: async () => "saved" }));
