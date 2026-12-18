import { demoDashboard, ownDashboard, type Dashboard } from "./dashboardScope";
import { currentAccount } from "./session";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * The dashboard of a shelter flow from its URL. Without "?dashboard=own" it is the demo. "own" needs the login of a
 * shelter member, else the result is null and the page sends the person to "For shelters".
 */
export async function dashboardOf(searchParams: SearchParams): Promise<Dashboard | null> {
  if ((await searchParams).dashboard !== "own") return demoDashboard;
  const account = await currentAccount();
  return account?.shelter_id ? ownDashboard(account.shelter_id, account.shelter_status === "approved") : null;
}
