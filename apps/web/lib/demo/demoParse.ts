import { isDemoCampaign, isDemoUpdate } from "./demoChecks";
import type { DemoData } from "./demoTypes";

const listOf = <T>(value: unknown, check: (item: unknown) => item is T): T[] =>
  Array.isArray(value) ? value.filter(check) : [];

/** The demo data of the stored text. Text that is not demo data gives empty lists; a bad item is left out. */
export function parseDemo(text: string | null | undefined): DemoData {
  if (!text) return { campaigns: [], updates: [] };
  try {
    const value = JSON.parse(text) as Partial<DemoData> | null;
    return { campaigns: listOf(value?.campaigns, isDemoCampaign), updates: listOf(value?.updates, isDemoUpdate) };
  } catch {
    return { campaigns: [], updates: [] };
  }
}
