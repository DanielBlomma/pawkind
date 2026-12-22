export type Kind = "text" | "large-text" | "ui";

/**
 * A rendered colour pair. The contrast uses measured when it is there, and the foreground with the opacity over it.
 * The contrast list uses foreground and background.
 */
export type Pair = { kind: Kind; foreground: string; background: string; measured?: string; opacity?: number; where: string };
