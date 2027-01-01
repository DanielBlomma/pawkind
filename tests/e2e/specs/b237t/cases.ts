/**
 * B-237: the age texts of the test campaigns. With the test model (specs/b71t/model), a dog has the label above
 * 1.23 months and a cat above 2.32 months. The mean age is 1.72 months: a dog has the label, and a cat does not.
 */
export type Case = { species: "cat" | "dog"; age: string; label: boolean };

/** A clear age, no age and an unclear age for each species. They are the first cards, for the proof pictures. */
const first: Case[] = [
  { species: "dog", age: "1 month", label: false },
  { species: "dog", age: "", label: true },
  { species: "dog", age: "old", label: true },
  { species: "cat", age: "2 years", label: true },
  { species: "cat", age: "", label: false },
  { species: "cat", age: "old", label: false },
];

/** Texts that the code can read. "2 months 2 weeks" has the label only when the code adds the two units. */
const clear: Case[] = [
  { species: "dog", age: "2 years", label: true },
  { species: "cat", age: "2 months", label: false },
  { species: "cat", age: "2 tahun", label: true },
  { species: "cat", age: "3 bulan", label: true },
  { species: "cat", age: "  2 YEARS  ", label: true },
  { species: "cat", age: "1 year 6 months", label: true },
  { species: "cat", age: "2 months 2 weeks", label: true },
];

/** More unclear texts: each gives the mean age. The last text has 50 characters, the maximum. */
const unclear = ["3", "2-3 years", "-2 years", "1200 years", "🐶🎂", "Maybe 2 years, we found this pet near the markets."];

export const cases: Case[] = [
  ...first,
  ...clear,
  ...unclear.flatMap((age): Case[] => [
    { species: "cat", age, label: false },
    { species: "dog", age, label: true },
  ]),
];

/** The name of the animal, so that each picture shows the species and the age text. */
export const nameOf = ({ species, age }: Case) => `${species}: ${age.trim() || "no age"}`;
