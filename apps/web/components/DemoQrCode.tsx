import { logoHole, qrModules, qrPath } from "../lib/qrModules";
import { PawShapes } from "./shell/PawMark";

/**
 * The demo QR code as an svg image with a text alternative, and the PawKind paw in the middle (#3148). The modules
 * and the paw have the text colour of the theme on the surface, so each theme keeps its listed contrast.
 */
export function DemoQrCode({ text, label }: { text: string; label: string }) {
  const modules = qrModules(text);
  const size = modules.length;
  const { start, side } = logoHole(size);
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${size} ${size}`} className="donate-qr-code">
      <path d={qrPath(modules)} fill="currentColor" shapeRendering="crispEdges" />
      <svg x={start + 1} y={start + 1} width={side - 2} height={side - 2} viewBox="0 0 32 32" className="donate-qr-logo">
        <PawShapes />
      </svg>
    </svg>
  );
}
