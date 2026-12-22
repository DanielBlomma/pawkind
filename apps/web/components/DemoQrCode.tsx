import { qrModules, qrPath, quietZone } from "../lib/qrModules";

/**
 * The demo QR code as an svg image with a text alternative. A QR code is always black on white with a white quiet
 * zone, in each theme, because a reader needs this contrast.
 */
export function DemoQrCode({ text, label }: { text: string; label: string }) {
  const modules = qrModules(text);
  const size = modules.length + 2 * quietZone;
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className="donate-qr-code">
      <rect width={size} height={size} fill="#fff" />
      <path d={qrPath(modules)} fill="#000" />
    </svg>
  );
}
