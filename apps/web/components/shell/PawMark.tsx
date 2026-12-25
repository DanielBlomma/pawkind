import { pawPad, pawToe, pawToes } from "../../lib/pawShapes";

/** The shapes of the paw of the artifact brand, in a 32 x 32 view box. */
export function PawShapes() {
  return (
    <>
      {pawToes.map((toe) => (
        <ellipse key={toe.cx} {...toe} {...pawToe} fill="currentColor" />
      ))}
      <path d={pawPad} fill="currentColor" />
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
