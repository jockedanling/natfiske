import type { Email } from "../engine/schema.ts";
import type { EmailResult } from "../engine/scoring.ts";

interface InboxProps {
  emails: readonly Email[];
  results: Readonly<Record<string, EmailResult | undefined>>;
  openEmailId: string | null;
  onOpen: (emailId: string) => void;
}

/** The level's emails, styled like an ordinary mail client. */
export function Inbox({ emails, results, openEmailId, onOpen }: InboxProps) {
  return (
    <nav aria-label="Inkorg">
      <h2 className="border-b border-slate-200 p-4 font-semibold">Inkorg</h2>
      <ul>
        {emails.map((email) => {
          const result = results[email.id];
          const open = email.id === openEmailId;
          return (
            <li key={email.id} className="border-b border-slate-200">
              <button
                type="button"
                aria-current={open ? "true" : undefined}
                onClick={() => onOpen(email.id)}
                className={`block w-full border-l-4 px-3 py-3 text-left text-sm -outline-offset-2 ${
                  open
                    ? "border-sjo bg-slate-100"
                    : "border-transparent hover:bg-slate-50"
                }`}
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span
                    className={`truncate ${result ? "text-slate-600" : "font-semibold"}`}
                  >
                    {email.from.name}
                  </span>
                  <span className="shrink-0 text-xs text-slate-600">
                    {email.receivedAt}
                  </span>
                </span>
                <span
                  className={`block truncate ${result ? "text-slate-600" : ""}`}
                >
                  {email.subject.text}
                </span>
                <span className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-full ${
                      result
                        ? result.correct
                          ? "bg-sjomarke"
                          : "bg-flote"
                        : "bg-sjo"
                    }`}
                  />
                  {result
                    ? `${result.correct ? "Rätt dom" : "Fel dom"}, ${result.points} p`
                    : "Oläst"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
