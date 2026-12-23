/** The logged-in account of GET /auth/me. The shelter fields are null for the moderator and a donor (B-119). */
export interface Account {
  email: string;
  role: "shelter_member" | "moderator" | "donor";
  shelter_id: string | null;
  shelter_name: string | null;
  /** A new shelter waits for review (B-62). The moderator decides (B-26), with a reason for a rejection. */
  shelter_status: "waiting_for_review" | "approved" | "rejected" | null;
  shelter_reason: string | null;
}
