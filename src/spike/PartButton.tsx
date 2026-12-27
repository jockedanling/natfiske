import type { KeyboardEvent, ReactNode } from "react";
import type { SpikePart } from "./spikeEmail.ts";

interface PartButtonProps {
  part: SpikePart;
  selected: boolean;
  flagged: boolean;
  /** Shown after the verdict: was this part's clue found or missed? */
  reveal?: "hit" | "missed";
  onSelect: (partId: string) => void;
  onHoverLink?: (href: string | null) => void;
  children?: ReactNode;
}

const stateClasses = (
  selected: boolean,
  flagged: boolean,
  reveal: "hit" | "missed" | undefined,
) =>
  [
    "cursor-pointer rounded-sm transition-colors",
    "focus-visible:ring-2 focus-visible:ring-blue-600",
    reveal ? "" : "focus-visible:outline-hidden",
    "[-webkit-touch-callout:none]",
    flagged ? "bg-amber-200" : "hover:bg-slate-100",
    selected ? "ring-2 ring-blue-500" : "",
    reveal === "hit" ? "outline-2 outline-green-600" : "",
    reveal === "missed" ? "outline-2 outline-dashed outline-red-600" : "",
  ].join(" ");

/**
 * A clickable part of an email. Sentences and links inside running text are
 * spans with role="button" so they wrap across lines like normal text; header
 * fields and attachments are real <button> elements.
 */
export function PartButton({
  part,
  selected,
  flagged,
  reveal,
  onSelect,
  onHoverLink,
  children,
}: PartButtonProps) {
  const content = children ?? part.text;
  const linkHandlers =
    part.kind === "link" && onHoverLink
      ? {
          onMouseEnter: () => onHoverLink(part.detail ?? null),
          onMouseLeave: () => onHoverLink(null),
          onFocus: () => onHoverLink(part.detail ?? null),
          onBlur: () => onHoverLink(null),
        }
      : {};

  if (part.kind === "text" || part.kind === "link") {
    const onKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSelect(part.id);
      }
    };
    return (
      // A <button> cannot wrap across lines like running text, so sentence
      // parts are spans with button semantics (docs/ARCHITECTURE.md, "HTML-element").
      <span
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
        role="button"
        tabIndex={0}
        aria-pressed={flagged}
        data-part-id={part.id}
        onClick={() => onSelect(part.id)}
        onKeyDown={onKeyDown}
        className={`box-decoration-clone ${stateClasses(selected, flagged, reveal)} ${
          part.kind === "link" ? "text-blue-700 underline" : ""
        }`}
        {...linkHandlers}
      >
        {content}
      </span>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={flagged}
      data-part-id={part.id}
      onClick={() => onSelect(part.id)}
      className={`px-1 text-left ${stateClasses(selected, flagged, reveal)}`}
    >
      {content}
    </button>
  );
}
