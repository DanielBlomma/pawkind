import { states } from "./all";
import { scanStates } from "./run";

// B-138: the states after a visitor action, with the same locales, settings modes and themes as axe.spec.ts.
scanStates(states);
