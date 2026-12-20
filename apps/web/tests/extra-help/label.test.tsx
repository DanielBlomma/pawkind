import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { BrowseCard } from "../../components/BrowseCard";
import { CampaignHero } from "../../components/CampaignHero";
import { renderIn } from "../helpers/renderIn";
import { label, view } from "./views";

afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, the card and the campaign page show the label as text", (locale) => {
  renderIn(locale, <ul><BrowseCard view={view("a", true)} locale={locale} /></ul>);
  const card = screen.getByRole("listitem");
  expect(within(card).getByText(label[locale]).className).toBe("extra-help-label");
  cleanup();
  renderIn(locale, <CampaignHero view={view("a", true)} />);
  expect(screen.getByText(label[locale]).tagName).toBe("P");
});

test.each([false, undefined])("when the flag is %s, there is no label", (flag) => {
  renderIn("en", <ul><BrowseCard view={view("a", flag)} locale="en" /></ul>);
  renderIn("en", <CampaignHero view={view("b", flag)} />);
  expect(screen.queryByText(label.en)).toBeNull();
  expect(document.querySelector(".extra-help-label")).toBeNull();
});
