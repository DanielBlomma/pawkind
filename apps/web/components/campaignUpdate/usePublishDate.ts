import { malaysiaDate } from "../../lib/date";
import { localDate } from "../../lib/receipts";
import { useDashboard } from "../DashboardContext";

/** The date of a new update in the preview: the API keeps the Malaysia date (B-32); the demo keeps the browser date. */
export function usePublishDate(): string {
  return useDashboard().api ? malaysiaDate(new Date()) : localDate(new Date());
}
