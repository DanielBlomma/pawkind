/** The login of this request: a donor, another role (shelter staff or the moderator), or no login. */
export type ReceiptRole = "donor" | "other" | "none";

/** What the receipt needs of the login (B-119): the role, and for a donor the follow of the campaign in the account. */
export interface ReceiptLogin {
  role: ReceiptRole;
  followed: boolean;
}

export const noLogin: ReceiptLogin = { role: "none", followed: false };
