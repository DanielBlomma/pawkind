"use client";

import { useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { SharePost } from "../../lib/shareKit";
import { useCopyBusy } from "./copyLock";
import { CopyNote } from "./CopyNote";
import type { CopyNote as Note } from "./useCopyPost";

type Props = { post: SharePost; facts: Locale; base: string; note: Note; onCopy: (post: SharePost, textId: string) => void };

/** The text of a post. The care need has the language of the facts (facts), and the campaign link is a real link. */
function PostText({ post, facts, id }: { post: SharePost; facts: Locale; id: string }) {
  return (
    <p id={id} lang={post.locale} className="share-kit-text">
      {post.parts.map((part, index) => {
        if (part.kind === "link") return <a key={index} href={part.text} className="pk-link">{part.text}</a>;
        return part.kind === "care_need" ? <span key={index} lang={facts}>{part.text}</span> : part.text;
      })}
    </p>
  );
}

/**
 * One post: the network, the full text, and Copy. The language heading describes the button. While a copy runs, Copy is
 * unavailable (aria-disabled), so the focus stays on the button that the shelter pushed.
 */
export function SharePostItem({ post, facts, base, note, onCopy }: Props) {
  const t = useTranslations("ShareKit");
  const busy = useCopyBusy();
  const network = t(`network.${post.network}`);
  const textId = `${base}-${post.locale}-${post.network}`;
  return (
    <li className="share-kit-post">
      <h5>{network}</h5>
      <PostText post={post} facts={facts} id={textId} />
      <button
        type="button"
        className="pk-button pk-button--secondary"
        aria-describedby={`${base}-${post.locale}`}
        aria-disabled={busy || undefined}
        onClick={() => onCopy(post, textId)}
      >
        {t("copy", { network })}
      </button>
      <CopyNote note={note} post={post} />
    </li>
  );
}
