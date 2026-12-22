import { fetchMyAnimals } from "./myAnimals";
import { noLogin, type ReceiptLogin } from "./receiptRole";
import { sessionAccount } from "./session";

/** The login of the receipt of a campaign. Without an answer of the API, the page works as without login. */
export async function receiptLogin(campaignId: string): Promise<ReceiptLogin> {
  const account = await sessionAccount();
  if (!account || account === "unavailable") return noLogin;
  if (account.role !== "donor") return { role: "other", followed: false };
  const animals = await fetchMyAnimals();
  return { role: "donor", followed: Boolean(animals?.campaigns.some((item) => item.id === campaignId && item.followed)) };
}
