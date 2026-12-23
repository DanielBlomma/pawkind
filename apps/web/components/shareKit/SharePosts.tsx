"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";

import type { Locale } from "../../i18n/routing";
import type { SharePost } from "../../lib/shareKit";
import { SharePostItem } from "./SharePostItem";
import { useCopyPost } from "./useCopyPost";

/** The posts in groups of one language, in the sequence of the API: the language of the shelter first. */
function byLanguage(texts: SharePost[]): [Locale, SharePost[]][] {
  const locales = [...new Set(texts.map((post) => post.locale))];
  return locales.map((locale) => [locale, texts.filter((post) => post.locale === locale)]);
}

/** The 6 posts of a ready kit. The note of a copy shows below its post (SharePostItem). */
export function SharePosts({ texts, facts }: { texts: SharePost[]; facts: Locale }) {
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
              <SharePostItem key={post.network} post={post} facts={facts} base={base} note={note} onCopy={copy} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
