import { qrModules, qrPath, quietZone } from "../lib/qrModules";

/**
 * The demo QR code as an svg image with a text alternative. The dark modules have the text colour of the theme on the
 * surface, so each theme keeps its listed contrast. Nobody must scan it: it is a demo.
 */
export function DemoQrCode({ text, label }: { text: string; label: string }) {
  const modules = qrModules(text);
  const size = modules.length + 2 * quietZone;
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className="donate-qr-code">
      <path d={qrPath(modules)} fill="currentColor" />
    </svg>
  );
}
