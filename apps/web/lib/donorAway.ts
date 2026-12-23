import { redirect } from "../i18n/navigation";
import { currentAccount } from "./session";

/**
 * A donor account has no shelter pages and no moderator pages (B-119), also not the open demo pages. They send a
 * donor to "My animals". Each other visitor stays.
 */
export async function sendDonorAway(locale: string): Promise<void> {
  if ((await currentAccount())?.role === "donor") redirect({ href: "/my-animals", locale });
}
