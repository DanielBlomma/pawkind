export type Kind = "text" | "large-text" | "ui";

/**
 * A rendered colour pair. The contrast uses painted and measured when they are there (the colours of the pixels).
 * The contrast list uses foreground and background (the CSS colours).
 */
export type Pair = { kind: Kind; foreground: string; background: string; measured?: string; painted?: string; where: string };
