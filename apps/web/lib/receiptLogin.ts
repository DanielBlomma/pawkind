import { fetchMyAnimals } from "./myAnimals";
import { noLogin, type ReceiptLogin } from "./receiptRole";
import { sessionAccount } from "./session";

/**
 * The login of the receipt of a campaign. When the API does not give the account, the page works as without login.
 * When it does not give the follow of a donor, followed is null.
 */
export async function receiptLogin(campaignId: string): Promise<ReceiptLogin> {
  const account = await sessionAccount();
  if (!account || account === "unavailable") return noLogin;
  if (account.role !== "donor") return { role: "other", followed: false };
  const animals = await fetchMyAnimals();
  const followed = animals && animals.campaigns.some((item) => item.id === campaignId && item.followed);
  return { role: "donor", followed };
}
