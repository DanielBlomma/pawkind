import { eligible, messages, money, need, type Campaign, type Locale } from "./data";
import type { Card } from "./page";

const rules = ["cause", "verified", "amount"] as const;
type Rule = (typeof rules)[number];

function matches(c: Campaign, cause: string, amount: number | null): Rule[] {
  const match = { cause: cause !== "" && c.cause === cause, verified: c.verified, amount: amount !== null && need(c) <= amount };
  return rules.filter((rule) => match[rule]);
}

/** The text of a rule on the card of the campaign, from the message files. */
export function ruleText(c: Campaign, rule: Rule, locale: Locale) {
  const m = messages[locale];
  if (rule === "cause") return m.Sponsors.ruleCause.replace("{cause}", m.Causes[c.cause]);
  if (rule === "verified") return m.Sponsors.ruleVerified;
  return m.Sponsors.ruleAmount.replace("{amount}", money(need(c), locale));
}

/** The test oracle of #2579: the 3 best campaigns with one rule or more, and their rules. */
export function expectedCards(list: Campaign[], locale: Locale, cause: string, amount: number | null): Card[] {
  const key = (c: Campaign) => [...rules.map((rule) => Number(!matches(c, cause, amount).includes(rule))), need(c)];
  const order = (a: Campaign, b: Campaign) =>
    key(a).map((value, i) => value - key(b)[i]).find((d) => d !== 0) ?? (a.id < b.id ? -1 : 1);
  return eligible(list, cause)
    .filter((c) => matches(c, cause, amount).length > 0)
    .sort(order)
    .slice(0, 3)
    .map((c) => ({
      name: c.name[locale],
      why: messages[locale].Sponsors.whyTitle,
      rules: matches(c, cause, amount).map((rule) => ruleText(c, rule, locale)),
    }));
}
