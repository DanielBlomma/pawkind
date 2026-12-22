import type { ReceiptLogin } from "../lib/receiptRole";
import { AccountFollow } from "./AccountFollow";
import { FollowButton } from "./FollowButton";
import { FollowUnknown } from "./FollowUnknown";

interface Props {
  campaignId: string;
  animal: { id: string; name: string };
  login: ReceiptLogin;
  /** The one follow error of the receipt (ReceiptNext). */
  failed: boolean;
  onSaved: (saved: boolean) => void;
}

/**
 * Follow on the receipt: in the browser without login (#2214), in the account of a donor (B-119), or an alert with
 * Try again when the API did not give the follow of the donor.
 */
export function ReceiptFollow({ campaignId, animal, login, failed, onSaved }: Props) {
  if (login.role !== "donor") return <FollowButton animalId={animal.id} animal={animal.name} />;
  if (login.followed === null) return <FollowUnknown />;
  const follow = { campaignId, animal: animal.name, followed: login.followed };
  return <AccountFollow {...follow} failed={failed} onSaved={onSaved} />;
}
