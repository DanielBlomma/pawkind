import { calmGarden } from "./candidates/calmGarden";
import type { Candidate } from "./candidates/shared";
import { sunnyShelter } from "./candidates/sunnyShelter";
import { warmClay } from "./candidates/warmClay";

export type { Candidate } from "./candidates/shared";

/** The 3 candidate looks of B-51 (docs/design.md). The app does not use them until Daniel picks one. */
export const candidates = { warmClay, calmGarden, sunnyShelter } satisfies Record<string, Candidate>;
