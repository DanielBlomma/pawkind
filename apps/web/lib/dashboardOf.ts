import { demoDashboard, ownDashboard, type Dashboard } from "./dashboardScope";
import { currentAccount } from "./session";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * The dashboard of a shelter flow from its URL. Without "?dashboard=own" it is the demo. "own" needs the login of a
 * shelter member, else the result is null and the page sends the person to "For shelters". A donor gets null.
 */
export async function dashboardOf(searchParams: SearchParams): Promise<Dashboard | null> {
  const own = (await searchParams).dashboard === "own";
  const account = await currentAccount();
  // A donor account has no shelter pages, also not the demo (B-119).
  if (account?.role === "donor") return null;
  if (!own) return demoDashboard;
  return account?.shelter_id ? ownDashboard(account.shelter_id, account) : null;
}
