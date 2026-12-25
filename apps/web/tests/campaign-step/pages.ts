import type { Metadata } from "next";
import type { ReactElement } from "react";

type Query = Record<string, string | undefined>;
type Props = { params: Promise<{ locale: string; id: string }>; searchParams: Promise<Query> };
type Step = { default: (props: Props) => Promise<ReactElement>; generateMetadata: (props: Props) => Promise<Metadata> };

const folder = "../../app/[locale]/campaigns/[id]";
/** The page of each step with its query. Import it after the mocks. */
export const steps = [
  { name: "donate", page: (await import(`${folder}/donate/page.tsx`)) as Step, query: {} },
  { name: "review", page: (await import(`${folder}/donate/review/page.tsx`)) as Step, query: { amount: "20" } },
  { name: "receipt", page: (await import(`${folder}/donate/receipt/page.tsx`)) as Step, query: { ref: "SIM-TEST" } },
  { name: "sponsor", page: (await import(`${folder}/sponsor/page.tsx`)) as Step, query: {} },
];

export const props = (locale: string, id: string, query: Query): Props => ({
  params: Promise.resolve({ locale, id }),
  searchParams: Promise.resolve(query),
});
