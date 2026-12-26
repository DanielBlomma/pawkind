"use client";

import { useEffect, useRef } from "react";

/** True when a part of the element is in the window. */
function inView(element: Element | null) {
  const box = element?.getBoundingClientRect();
  return Boolean(box && box.bottom > 0 && box.top < window.innerHeight);
}

/**
 * A live region right below its button, always on the page. When the text changes, the button is in view and the note is
 * not, the page scrolls just enough to show the note. The focus stays on the button.
 */
export function StatusNote({ text, className }: { text: string; className: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (text && element && inView(element.previousElementSibling)) element.scrollIntoView({ block: "nearest" });
  }, [text]);
  return (
    <p ref={ref} role="status" className={className}>
      {text}
    </p>
  );
}
