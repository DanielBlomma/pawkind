export type Kind = "text" | "large-text" | "ui";

/** A rendered colour pair. The contrast uses measured when it is there, and the contrast list uses background. */
export type Pair = { kind: Kind; foreground: string; background: string; measured?: string; where: string };
