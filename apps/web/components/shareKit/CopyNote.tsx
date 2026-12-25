"use client";

import { useTranslations } from "next-intl";

import type { SharePost } from "../../lib/shareKit";
import { StatusNote } from "./StatusNote";
import type { CopyNote as Note } from "./useCopyPost";

/**
 * The live region of one post, next to its Copy button, so a sighted user also sees the result. It says the result of a
 * copy of this post in the language of the page, and stays empty for the other posts.
 */
export function CopyNote({ note, post }: { note: Note; post: SharePost }) {
  const t = useTranslations("ShareKit");
  const values = { network: t(`network.${post.network}`), language: t(`languageName.${post.locale}`) };
  const text = note?.post === post ? t(note.copied ? "copied" : "blocked", values) : "";
  return <StatusNote text={text} className="share-kit-note" />;
}
