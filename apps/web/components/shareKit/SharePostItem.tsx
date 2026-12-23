"use client";

import { useTranslations } from "next-intl";

import type { SharePost } from "../../lib/shareKit";

type Props = { post: SharePost; base: string; onCopy: (post: SharePost, textId: string) => void };

/** The text of a post. Its campaign link is a real link, so the shelter can open the page that the post gives. */
function PostText({ post, id }: { post: SharePost; id: string }) {
  const at = post.text.lastIndexOf(post.link);
  const parts = at < 0 ? [post.text, "", ""] : [post.text.slice(0, at), post.link, post.text.slice(at + post.link.length)];
  return (
    <p id={id} lang={post.locale} className="share-kit-text">
      {parts[0]}
      {parts[1] && (
        <a href={post.link} className="pk-link">
          {parts[1]}
        </a>
      )}
      {parts[2]}
    </p>
  );
}

/** One post: the network, the full text in its language, and Copy. The language heading describes the button. */
export function SharePostItem({ post, base, onCopy }: Props) {
  const t = useTranslations("ShareKit");
  const network = t(`network.${post.network}`);
  const textId = `${base}-${post.locale}-${post.network}`;
  return (
    <li className="share-kit-post">
      <h5>{network}</h5>
      <PostText post={post} id={textId} />
      <button
        type="button"
        className="pk-button pk-button--secondary"
        aria-describedby={`${base}-${post.locale}`}
        onClick={() => onCopy(post, textId)}
      >
        {t("copy", { network })}
      </button>
    </li>
  );
}
