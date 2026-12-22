export type SignupField = "shelterName" | "email" | "password";
export type SignupError =
  | "errorEmpty"
  | "errorEmail"
  | "errorShort"
  | "errorTaken"
  | "errorInvalid"
  | "errorTooMany"
  | "errorUnavailable";
/** An error of the sign-up form, and the field that has the problem. */
export type SignupProblem = { error: SignupError; field?: SignupField };

/** The same rules as POST /auth/signup: 3 filled fields, an email with @, and 12 characters or more in the password. */
export function checkSignup(name: string, email: string, password: string): SignupProblem | null {
  const values = [["shelterName", name.trim()], ["email", email.trim()], ["password", password]] as const;
  const empty = values.find(([, value]) => !value);
  if (empty) return { error: "errorEmpty", field: empty[0] };
  if (!email.includes("@")) return { error: "errorEmail", field: "email" };
  // The API counts characters, not UTF-16 units.
  if ([...password].length < 12) return { error: "errorShort", field: "password" };
  return null;
}

/** The error of an answer of the API. An email that has an account is a problem of the email field. */
export const serverProblems = {
  taken: { error: "errorTaken", field: "email" },
  invalid: { error: "errorInvalid" },
  tooMany: { error: "errorTooMany" },
  unavailable: { error: "errorUnavailable" },
} as const satisfies Record<string, SignupProblem>;
