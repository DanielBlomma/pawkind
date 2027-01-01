import { Component, type ReactNode } from "react";

/** The focused element and its top in the window. */
type Place = { element: Element; top: number };

/** The place of the focused element, or null when it is not in the window: then a scroll moves what the shelter looks at. */
function focusedPlace(): Place | null {
  const element = document.activeElement;
  if (!element || element === document.body) return null;
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight ? { element, top } : null;
}

/**
 * Keeps the focused element at its place in the window when the children change their height above it (B-245). It reads
 * the place just before each change, so a scroll of the shelter stays. React has no Hook that can do this.
 */
export class KeepPlace extends Component<{ children: ReactNode }> {
  getSnapshotBeforeUpdate() {
    return focusedPlace();
  }

  componentDidUpdate(_props: unknown, _state: unknown, before: Place | null) {
    if (!before?.element.isConnected) return;
    const moved = before.element.getBoundingClientRect().top - before.top;
    if (!moved) return;
    const target = window.scrollY + moved;
    // Next to a longer preview, the form grows but the page does not. The page must be long enough for the scroll.
    document.body.style.minHeight = `${target + window.innerHeight}px`;
    window.scrollTo(window.scrollX, target);
  }

  componentWillUnmount() {
    document.body.style.minHeight = "";
  }

  render() {
    return this.props.children;
  }
}
