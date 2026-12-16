import "@pawkind/design-system/styles.css";

import { themeCss } from "@pawkind/design-system";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "PawKind",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <style>{themeCss()}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
