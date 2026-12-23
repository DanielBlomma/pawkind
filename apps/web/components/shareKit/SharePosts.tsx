"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";

import type { Locale } from "../../i18n/routing";
import type { CareNeed, SharePost } from "../../lib/shareKit";
import { SharePostItem } from "./SharePostItem";
import { useCopyPost, type CopyNote } from "./useCopyPost";

/** The posts in groups of one language, in the sequence of the API: the language of the shelter first. */
function byLanguage(texts: SharePost[]): [Locale, SharePost[]][] {
  const locales = [...new Set(texts.map((post) => post.locale))];
  return locales.map((locale) => [locale, texts.filter((post) => post.locale === locale)]);
}

/** The 6 posts of a ready kit, and one live region that says the result of each copy in the language of the page. */
export function SharePosts({ texts, care }: { texts: SharePost[]; care: CareNeed }) {
  const t = useTranslations("ShareKit");
  const { note, copy } = useCopyPost();
  const base = useId();
  return (
    <>
      <p>{t("intro")}</p>
      {byLanguage(texts).map(([locale, posts]) => (
        <section key={locale} aria-labelledby={`${base}-${locale}`}>
          <h4 id={`${base}-${locale}`}>{t(`language.${locale}`)}</h4>
          <ul className="share-kit-posts">
            {posts.map((post) => (
              <SharePostItem key={post.network} post={post} care={care} base={base} onCopy={copy} />
            ))}
          </ul>
        </section>
      ))}
      <p role="status" className="share-kit-note">
        <Note note={note} />
      </p>
    </>
  );
}

function Note({ note }: { note: CopyNote }) {
  const t = useTranslations("ShareKit");
  if (!note) return null;
  const values = { network: t(`network.${note.post.network}`), language: t(`languageName.${note.post.locale}`) };
  return t(note.copied ? "copied" : "blocked", values);
}
