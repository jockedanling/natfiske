import type { Part, PartKind } from "../engine/parts.ts";
import { GameButton } from "./GameButton.tsx";

interface InspectorProps {
  part: Part | null;
  flagged: boolean;
  onToggleFlag: (partId: string) => void;
  onClose: () => void;
}

const KIND_LABEL: Record<PartKind, string> = {
  from: "Avsändare",
  subject: "Ämnesrad",
  text: "Text",
  link: "Länk",
  attachment: "Bilaga",
};

const DETAIL_LABEL: Partial<Record<PartKind, string>> = {
  from: "Hela adressen",
  link: "Leder till",
  attachment: "Fil",
};

/**
 * Details about the selected part, and the flag button. A side panel from
 * 768 px; below that a bottom sheet while a part is selected.
 */
export function Inspector({
  part,
  flagged,
  onToggleFlag,
  onClose,
}: InspectorProps) {
  return (
    <aside
      aria-label="Granskning"
      className={`bg-skum p-4 text-black md:sticky md:top-4 md:w-72 md:shrink-0 md:rounded-2xl ${
        part
          ? "fixed inset-x-0 bottom-0 z-10 max-h-64 overflow-y-auto rounded-t-2xl border-t-4 border-sjo md:bottom-auto md:max-h-none md:border-t-0"
          : "rounded-2xl"
      }`}
    >
      {part ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="voice text-xl">{KIND_LABEL[part.kind]}</h2>
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-md px-3 text-sm font-medium md:hidden"
            >
              Stäng
            </button>
          </div>
          <p className="line-clamp-3 break-words md:line-clamp-none">
            {part.text}
          </p>
          {part.detail && (
            <p>
              <span className="block text-[13px]">
                {DETAIL_LABEL[part.kind]}
              </span>
              <strong className="font-semibold break-all">{part.detail}</strong>
            </p>
          )}
          <GameButton onClick={() => onToggleFlag(part.id)}>
            <span aria-hidden="true">⚑ </span>
            {flagged ? "Ta bort flagga" : "Flagga som misstänkt"}
          </GameButton>
        </div>
      ) : (
        <p>
          Välj något i mejlet för att granska det. Flagga det som verkar
          misstänkt och avgör sedan om mejlet är phishing eller äkta.
        </p>
      )}
    </aside>
  );
}
