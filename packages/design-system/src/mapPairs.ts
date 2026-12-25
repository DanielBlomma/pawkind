import type { DiscoverPair } from "./discoverPairs";

type Colour = DiscoverPair["foreground"];
const texts = (foregrounds: Colour[], background: Colour): DiscoverPair[] =>
  foregrounds.map((foreground) => ({ foreground, background, kind: "text" }));

/** The pairs of the shelter map of Discover (B-75): the map box, the dot labels, the rows and the card. */
export const mapPairs: DiscoverPair[] = [
  ...texts(["mapMuted"], "mapSurface"),
  ...texts(["light"], "mapLabel"),
  ...texts(["surface"], "accent"),
  ...texts(["dim"], "surface"),
  ...texts(["foreground", "accent", "dim", "storyText"], "mapRowOn"),
  ...texts(["foregroundMuted"], "shelterCard"),
];
