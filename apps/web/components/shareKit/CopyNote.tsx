"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import type { SharePost } from "../../lib/shareKit";
import type { CopyNote as Note } from "./useCopyPost";

/** True when a part of the element is in the window. */
function inView(element: Element | null) {
  const box = element?.getBoundingClientRect();
  return Boolean(box && box.bottom > 0 && box.top < window.innerHeight);
}

/**
 * The live region of one post, always on the page and next to its Copy button, so a sighted user also sees the result.
 * It says the result of a copy of this post in the language of the page, and stays empty for the other posts. When the
 * button is in view and the note is not, the page scrolls just enough to show the note. The focus stays on the button.
 */
export function CopyNote({ note, post }: { note: Note; post: SharePost }) {
  const t = useTranslations("ShareKit");
  const ref = useRef<HTMLParagraphElement>(null);
  const mine = note?.post === post ? note : null;
  useEffect(() => {
    const element = ref.current;
    if (mine && element && inView(element.previousElementSibling)) element.scrollIntoView({ block: "nearest" });
  }, [mine]);
  const values = { network: t(`network.${post.network}`), language: t(`languageName.${post.locale}`) };
  return (
    <p ref={ref} role="status" className="share-kit-note">
      {mine ? t(mine.copied ? "copied" : "blocked", values) : null}
    </p>
  );
}
