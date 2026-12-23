"use client";

import { useTranslations } from "next-intl";

import type { SharePost } from "../../lib/shareKit";
import type { CopyNote as Note } from "./useCopyPost";

/**
 * The live region of one post, always on the page and next to its Copy button, so a sighted user also sees the result.
 * It says the result of a copy of this post in the language of the page, and stays empty for the other posts.
 */
export function CopyNote({ note, post }: { note: Note; post: SharePost }) {
  const t = useTranslations("ShareKit");
  const values = { network: t(`network.${post.network}`), language: t(`languageName.${post.locale}`) };
  return (
    <p role="status" className="share-kit-note">
      {note?.post === post ? t(note.copied ? "copied" : "blocked", values) : null}
    </p>
  );
}
