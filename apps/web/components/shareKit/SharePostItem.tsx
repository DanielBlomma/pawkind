"use client";

import { useTranslations } from "next-intl";

import type { CareNeed, SharePost } from "../../lib/shareKit";
import { postParts } from "../../lib/sharePostParts";
import { useCopyBusy } from "./copyLock";

type Props = { post: SharePost; care: CareNeed; base: string; onCopy: (post: SharePost, textId: string) => void };

/** The text of a post. The care need has the language of the shelter, and the campaign link is a real link. */
function PostText({ post, care, id }: { post: SharePost; care: CareNeed; id: string }) {
  return (
    <p id={id} lang={post.locale} className="share-kit-text">
      {postParts(post, care).map((part, index) => {
        if (part.kind === "link") return <a key={index} href={part.text} className="pk-link">{part.text}</a>;
        return part.kind === "care" ? <span key={index} lang={care.locale}>{part.text}</span> : part.text;
      })}
    </p>
  );
}

/**
 * One post: the network, the full text, and Copy. The language heading describes the button. While a copy runs, Copy is
 * unavailable (aria-disabled), so the focus stays on the button that the shelter pushed.
 */
export function SharePostItem({ post, care, base, onCopy }: Props) {
  const t = useTranslations("ShareKit");
  const busy = useCopyBusy();
  const network = t(`network.${post.network}`);
  const textId = `${base}-${post.locale}-${post.network}`;
  return (
    <li className="share-kit-post">
      <h5>{network}</h5>
      <PostText post={post} care={care} id={textId} />
      <button
        type="button"
        className="pk-button pk-button--secondary"
        aria-describedby={`${base}-${post.locale}`}
        aria-disabled={busy || undefined}
        onClick={() => onCopy(post, textId)}
      >
        {t("copy", { network })}
      </button>
    </li>
  );
}
