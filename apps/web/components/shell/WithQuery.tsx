"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";

type Render = (query: string) => ReactNode;

/**
 * Gives the query of the page ("?amount=20" or ""), so a language link keeps it. useSearchParams needs a Suspense
 * boundary on a static page: until the query is known, the links keep only the path.
 */
export function WithQuery({ children }: { children: Render }) {
  return (
    <Suspense fallback={children("")}>
      <Query render={children} />
    </Suspense>
  );
}

function Query({ render }: { render: Render }) {
  const query = useSearchParams().toString();
  return render(query ? `?${query}` : "");
}
