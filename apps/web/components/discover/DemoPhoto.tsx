import { useTranslations } from "next-intl";
import Image from "next/image";

interface Props {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  priority?: boolean;
}

/** A self-hosted CC0 demo photo (docs/design.md) with a visible Demo label (#2127). */
export function DemoPhoto({ className = "", alt, ...image }: Props) {
  const t = useTranslations("Discover");
  return (
    <div className={`discover-photo ${className}`}>
      <Image {...image} alt={alt} unoptimized />
      <p className="demo-label discover-photo-label">{t("demoLabel")}</p>
    </div>
  );
}
