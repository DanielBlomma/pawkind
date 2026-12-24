// formatMoney puts a no-break space after RM.
export const rm = (amount: string) => `RM ${amount}`;

/** The texts that the donor must see, as literal strings, so a run on old code fails on the page and not in a helper. */
export const en = {
  legend: "Choose an amount",
  other: "Another amount",
  field: "Amount in RM",
  hint: `From ${rm("5")} to ${rm("10,000")}, for example 25 or 25.50`,
  continue: "Continue to check",
  choose: "Choose an amount, or choose Another amount and enter it",
  required: "Enter the amount in RM",
  format: "Enter the amount as a number, for example 25 or 25.50",
  comma: "Use a full stop for cents, for example 25.50",
  min: `The amount is too small. Enter an amount from ${rm("5")} to ${rm("10,000")}`,
  max: `The amount is too large. Enter an amount from ${rm("5")} to ${rm("10,000")}`,
  reviewTitle: "Check your donation",
  terms: ["Amount", "Campaign", "Shelter"],
  change: "Change the amount",
  back: "Back to the amount",
  confirm: "I have paid (simulated)",
  receipt: "Thank you for your donation",
  noticeTitle: "Simulated payment – no real money moves",
  simulated: "Simulated",
  noticeText: "You do not need an account. This demo never asks for card details.",
  // The optional donor account on the receipt (#3113).
  account: { title: "Keep track of Milo", fields: ["Email", "Password"], submit: "Make an account" },
} as const;
