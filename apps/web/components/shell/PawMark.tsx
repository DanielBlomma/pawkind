/** The shapes of the paw of the artifact brand, in a 32 x 32 view box. */
export function PawShapes() {
  return (
    <>
      <ellipse cx="7" cy="11" rx="3" ry="4" fill="currentColor" />
      <ellipse cx="13" cy="6" rx="3" ry="4" fill="currentColor" />
      <ellipse cx="20" cy="6" rx="3" ry="4" fill="currentColor" />
      <ellipse cx="26" cy="11" rx="3" ry="4" fill="currentColor" />
      <path d="M16 29 C6 22 7 14 12 14 c2 0 3.2 1.2 4 2.6 C16.8 15.2 18 14 20 14 c5 0 6 8-4 15z" fill="currentColor" />
    </>
  );
}

/** The paw of the artifact brand. It is decoration: the brand text gives the name. */
export function PawMark() {
  return (
    <svg className="shell-paw" width="30" height="30" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <PawShapes />
    </svg>
  );
}
