import type { ReactNode } from "react";

/** The html element comes from app/[locale]/layout.tsx (and app/not-found.tsx), because it needs the locale. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
