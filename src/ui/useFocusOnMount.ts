import { useEffect, useRef } from "react";

/**
 * Moves focus to an element when its screen appears, so keyboard and screen
 * reader users continue there instead of where the old screen's button was.
 */
export function useFocusOnMount<T extends HTMLElement>(options?: FocusOptions) {
  const ref = useRef<T>(null);
  const preventScroll = options?.preventScroll ?? false;
  useEffect(() => {
    ref.current?.focus({ preventScroll });
  }, [preventScroll]);
  return ref;
}
