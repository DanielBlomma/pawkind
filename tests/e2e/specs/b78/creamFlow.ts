// B-78: the campaign page and the donation flow (T3), the sponsor pages (T4), and the shelter pages and the campaign
// editor of the demo (T5) have the look of the Discover cream list. buttons: the kind of button that the page must show.
// A page without a button waits for its heading.
export const flow: { name: string; path: string; buttons?: "primary" | "secondary" }[] = [
  { name: "campaign", path: "/campaigns/milo-vaccines", buttons: "primary" },
  { name: "amount", path: "/campaigns/milo-vaccines/donate", buttons: "primary" },
  { name: "review", path: "/campaigns/milo-vaccines/donate/review?amount=20", buttons: "primary" },
  { name: "receipt", path: "/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST", buttons: "secondary" },
  { name: "sponsor discovery", path: "/sponsors", buttons: "primary" },
  { name: "sponsor review", path: "/sponsors/review?campaigns=milo-vaccines,lucky-rescue&amount=500", buttons: "primary" },
  { name: "sponsor confirmation", path: "/sponsors/confirmation?ref=SIM-PAGE-TEST" },
  { name: "sponsor dashboard", path: "/sponsors/dashboard" },
  { name: "sponsor info", path: "/campaigns/milo-vaccines/sponsor" },
  { name: "for shelters", path: "/shelters", buttons: "primary" },
  { name: "sign-up", path: "/shelters/signup", buttons: "primary" },
  { name: "login", path: "/shelters/login", buttons: "primary" },
  { name: "demo dashboard", path: "/shelters/demo", buttons: "primary" },
  { name: "new campaign", path: "/shelters/new", buttons: "primary" },
  { name: "draft", path: "/shelters/drafts/draft-page-test", buttons: "primary" },
  { name: "update", path: "/campaigns/milo-vaccines/update", buttons: "primary" },
];
