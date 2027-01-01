import type { FocusEvent, KeyboardEvent, ReactNode } from "react";
import type { Part } from "../engine/parts.ts";

interface PartButtonProps {
  part: Part;
  selected: boolean;
  flagged: boolean;
  /** True once the email has a verdict: parts can no longer be selected. */
  locked: boolean;
  /** Shown after the verdict: was this part's clue found or missed? */
  reveal?: "hit" | "missed" | undefined;
  onSelect: (partId: string) => void;
  /** Called with the real address of a hovered or focused link, then null. */
  onPreviewLink: (href: string | null) => void;
  children?: ReactNode;
}

const canHover = () => window.matchMedia("(hover: hover)").matches;

/**
 * A clickable part of an email. Sentences and links inside running text are
 * spans with role="button" so they wrap across lines like normal text; header
 * fields and attachments are real <button> elements. Links are never <a href>.
 */
export function PartButton({
  part,
  selected,
  flagged,
  locked,
  reveal,
  onSelect,
  onPreviewLink,
  children,
}: PartButtonProps) {
  const inline = part.kind === "text" || part.kind === "link";
  const select = () => {
    if (!locked) onSelect(part.id);
  };
  const className = [
    "scroll-mb-72 rounded-[3px] [-webkit-touch-callout:none] md:scroll-mb-4",
    inline ? "box-decoration-clone" : "-mx-1 px-1 text-left",
    locked ? "cursor-default" : "cursor-pointer",
    flagged ? "bg-kardinal text-black" : locked ? "" : "hover:bg-slate-100",
    part.kind === "link" ? "underline" : "",
    part.kind === "link" && !flagged ? "text-sjo" : "",
    selected ? "ring-2 ring-sjo" : "",
    reveal === "hit" ? "outline-2 outline-offset-2 outline-sjomarke" : "",
    reveal === "missed"
      ? "outline-2 outline-offset-2 outline-dashed outline-flote"
      : "",
  ].join(" ");
  const shared = {
    "aria-pressed": flagged,
    "aria-disabled": locked,
    "data-part-id": part.id,
    onClick: select,
    className,
  };
  const content = (
    <>
      {reveal && <HookIcon />}
      {children ?? <PartText part={part} reveal={reveal} />}
      {flagged && <span aria-hidden="true"> ⚑</span>}
      {reveal && (
        <span className="sr-only">
          {reveal === "hit" ? " (krok du hittade)" : " (krok du missade)"}
        </span>
      )}
    </>
  );

  if (!inline) {
    return (
      <button type="button" {...shared}>
        {content}
      </button>
    );
  }

  const href = part.kind === "link" ? part.detail : undefined;
  const previewHandlers = href
    ? {
        onMouseEnter: () => {
          if (canHover()) onPreviewLink(href);
        },
        onMouseLeave: () => onPreviewLink(null),
        onFocus: (event: FocusEvent<HTMLSpanElement>) => {
          if (event.currentTarget.matches(":focus-visible"))
            onPreviewLink(href);
        },
        onBlur: () => onPreviewLink(null),
      }
    : {};

  return (
    // A <button> cannot wrap across lines like running text, so sentence
    // parts are spans with button semantics (docs/ARCHITECTURE.md, "HTML-element").
    <span
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="button"
      tabIndex={0}
      onKeyDown={(event: KeyboardEvent<HTMLSpanElement>) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          select();
        }
      }}
      {...shared}
      {...previewHandlers}
    >
      {content}
    </span>
  );
}

/** The part's text, with the exact phrase marked once the clue is revealed. */
function PartText({ part, reveal }: Pick<PartButtonProps, "part" | "reveal">) {
  if (!reveal || !part.highlight) return part.text;
  const { start, end } = part.highlight;
  return (
    <>
      {part.text.slice(0, start)}
      <mark
        className={`bg-transparent font-semibold text-black underline decoration-2 underline-offset-4 ${
          reveal === "hit" ? "decoration-sjomarke" : "decoration-flote"
        }`}
      >
        {part.text.slice(start, end)}
      </mark>
      {part.text.slice(end)}
    </>
  );
}

function HookIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 16"
      className="mr-1 inline h-4 w-3 fill-none stroke-black"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="M9 1 V10 a3.5 3.5 0 0 1 -7 0 V7 l2.5 2" />
    </svg>
  );
}
