import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { BrowseCard } from "../../components/BrowseCard";
import { CampaignHero } from "../../components/CampaignHero";
import { renderIn } from "../helpers/renderIn";
import { label, view } from "./views";

afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, the card and the campaign page show the label as text", (locale) => {
  renderIn(locale, <ul><BrowseCard view={view("a", true)} locale={locale} /></ul>);
  const card = document.querySelector<HTMLElement>("ul > li")!;
  expect(within(card).getByText(label[locale]).className).toBe("campaign-label");
  cleanup();
  renderIn(locale, <CampaignHero view={view("a", true)} />);
  expect(screen.getByText(label[locale]).tagName).toBe("LI");
});

test.each([false, undefined])("when the flag is %s, there is no label \"Needs extra help\"", (flag) => {
  renderIn("en", <ul><BrowseCard view={view("a", flag)} locale="en" /></ul>);
  renderIn("en", <CampaignHero view={view("b", flag)} />);
  expect(screen.queryByText(label.en)).toBeNull();
});
