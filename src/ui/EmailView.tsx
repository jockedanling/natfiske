import { Fragment, useEffect, useState } from "react";
import { toParts, type Part } from "../engine/parts.ts";
import type { Email, Verdict } from "../engine/schema.ts";
import type { EmailResult } from "../engine/scoring.ts";
import { PartButton } from "./PartButton.tsx";
import { StatusBar } from "./StatusBar.tsx";
import { useFocusOnMount } from "./useFocusOnMount.ts";

interface EmailViewProps {
  email: Email;
  flaggedPartIds: readonly string[];
  selectedPartId: string | null;
  /** Set once the email has a verdict: locks the parts and reveals the clues. */
  result: EmailResult | undefined;
  onSelect: (partId: string | null) => void;
  onVerdict: (verdict: Verdict) => void;
  onBack: () => void;
}

/** An open email. Render with key={email.id} so each email starts fresh. */
export function EmailView({
  email,
  flaggedPartIds,
  selectedPartId,
  result,
  onSelect,
  onVerdict,
  onBack,
}: EmailViewProps) {
  // Continue reading and tabbing from the email that was just opened.
  const articleRef = useFocusOnMount<HTMLElement>({ preventScroll: true });
  const [previewHref, setPreviewHref] = useState<string | null>(null);
  const { header, body, attachments } = toParts(email);
  const [from, subject] = header;
  const locked = result !== undefined;

  // Keep the selected part clear of the bottom sheet on small screens.
  useEffect(() => {
    if (!selectedPartId) return;
    articleRef.current
      ?.querySelector(`[data-part-id="${selectedPartId}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [articleRef, selectedPartId]);

  const partProps = (part: Part) => ({
    part,
    selected: part.id === selectedPartId,
    flagged: flaggedPartIds.includes(part.id),
    locked,
    reveal:
      result && part.clueId
        ? result.hits.includes(part.clueId)
          ? ("hit" as const)
          : ("missed" as const)
        : undefined,
    onSelect: (partId: string) =>
      onSelect(partId === selectedPartId ? null : partId),
    onPreviewLink: setPreviewHref,
  });

  return (
    <article
      ref={articleRef}
      tabIndex={-1}
      aria-label="Mejl"
      className="min-w-0 focus:outline-none"
    >
      {!locked && (
        <div className="border-b border-slate-200 p-2 lg:hidden">
          <button
            type="button"
            onClick={onBack}
            className="min-h-11 rounded-md px-3 text-sm font-medium text-sjo hover:bg-slate-100"
          >
            ‹ Inkorg
          </button>
        </div>
      )}

      <header className="space-y-1 border-b border-slate-200 p-4">
        <h2 className="text-xl font-semibold">
          {subject && <PartButton {...partProps(subject)} />}
        </h2>
        <p className="text-sm">
          <span className="mr-1 text-slate-600">Från: </span>
          {from && <PartButton {...partProps(from)} />}
        </p>
        <p className="text-[13px] text-slate-600">{email.receivedAt}</p>
      </header>

      <div className="max-w-[70ch] space-y-4 p-4 leading-[1.6]">
        {body.map((paragraph) => (
          <p key={paragraph[0]?.id}>
            {paragraph.map((part) => (
              <Fragment key={part.id}>
                {part.before === "space" && " "}
                {part.before === "break" && <br />}
                <PartButton {...partProps(part)} />
                {part.trailing}
              </Fragment>
            ))}
          </p>
        ))}
      </div>

      {attachments.length > 0 && (
        <section
          aria-label="Bilagor"
          className="flex flex-wrap gap-2 border-t border-slate-200 p-4 text-sm"
        >
          {attachments.map((part) => (
            <PartButton key={part.id} {...partProps(part)}>
              <span aria-hidden="true">📎 </span>
              {part.text}
            </PartButton>
          ))}
        </section>
      )}

      {!locked && (
        <div className="flex flex-wrap gap-2 border-t border-slate-200 p-4">
          <button
            type="button"
            onClick={() => onVerdict("phishing")}
            className="min-h-11 rounded-md bg-flote px-4 font-medium text-black"
          >
            Rapportera som phishing
          </button>
          <button
            type="button"
            onClick={() => onVerdict("legit")}
            className="min-h-11 rounded-md bg-sjomarke px-4 font-medium text-black"
          >
            Det är äkta
          </button>
        </div>
      )}

      <StatusBar href={previewHref} />
    </article>
  );
}
