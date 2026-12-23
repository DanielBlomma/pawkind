import { logIn } from "../../lib/login";
import { recordDonation } from "../../lib/recordDonation";
import { recordSponsorship } from "../../lib/recordSponsorship";
import { reportCampaign } from "../../lib/reportCampaign";
import { signUp } from "../../lib/signup";

/** The shared value of the web server and the API. Each run makes a new one. */
export const proof = crypto.randomUUID();

/** The server actions that call a rate-limited endpoint of the API (B-33). */
export const calls = {
  login: () => logIn("staff@example.org", "a password"),
  signup: () => signUp("Happy Tails", "new@example.org", "a long password"),
  donation: () => recordDonation("milo-vaccines", 20, "card", "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b"),
  report: () => reportCampaign("milo-vaccines", "other", ""),
  sponsorship: () =>
    recordSponsorship({ campaignIds: ["milo-vaccines"], amount: 100 }, "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2c"),
};
