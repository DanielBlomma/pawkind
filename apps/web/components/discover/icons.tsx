/** The play mark of the artifact. It is decoration: the link text says what the link does. */
export function Play({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true" focusable="false">
      <path d="M3 1.5v11l9-5.5z" fill="currentColor" />
    </svg>
  );
}

/** A shield with a tick. It is decoration: the text says who verified the need. */
export function Shield() {
  return (
    <svg className="story-shield" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

/** The red "live" dot of the artifact. It is decoration. */
export function LiveDot() {
  return (
    <span className="live-dot" aria-hidden="true">
      ●
    </span>
  );
}
