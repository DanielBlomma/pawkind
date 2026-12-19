/** A paw with a heart. It is decoration, so screen readers do not read it. */
export function PawHeart() {
  return (
    <svg className="discover-mark" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" focusable="false">
      <circle cx="12" cy="14" r="5" />
      <circle cx="24" cy="9" r="5" />
      <circle cx="36" cy="14" r="5" />
      <path d="M24 44 C10 34 8 26 13 22 C17 19 22 21 24 25 C26 21 31 19 35 22 C40 26 38 34 24 44 Z" />
    </svg>
  );
}

/** A shield with a tick. It is decoration: the text says who verified the need. */
export function Shield() {
  return (
    <svg className="discover-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
      <path d="M12 2 L20 5 V11 C20 16 16.5 20 12 22 C7.5 20 4 16 4 11 V5 Z" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M8 12 L11 15 L16 9" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
