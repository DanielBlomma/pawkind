// B-78 T6: the moderator pages, the provenance page, Help and Settings, as a visitor without login sees them. The
// moderator pages and the provenance page show the Log in pill; the demo queue shows the Approve pills.
export const other: { name: string; path: string; buttons?: "primary" | "secondary" }[] = [
  { name: "moderator queue", path: "/moderation", buttons: "primary" },
  { name: "demo queue", path: "/moderation/demo", buttons: "primary" },
  { name: "shelter history", path: "/moderation/shelters/paws-haven-kl", buttons: "primary" },
  { name: "campaign history", path: "/moderation/campaigns/milo-vaccines", buttons: "primary" },
  { name: "provenance", path: "/provenance/milo-vaccines", buttons: "primary" },
  { name: "help", path: "/help" },
  { name: "settings", path: "/settings" },
];
