import type { Level } from "../engine/schema.ts";
import { scoreLevel } from "../engine/scoring.ts";
import type { LevelRun } from "../engine/gameReducer.ts";
import { ConfirmButton } from "./ConfirmButton.tsx";

interface HudProps {
  level: Level;
  run: LevelRun;
  openEmailId: string | null;
  /** Leaves the level; the unfinished run is not kept (F10). */
  onLeave: () => void;
}

/** Level, one float per email, flags in the open email and total points. */
export function Hud({ level, run, openEmailId, onLeave }: HudProps) {
  const handled = Object.keys(run.results).length;
  const flagCount = openEmailId ? (run.flags[openEmailId] ?? []).length : 0;
  const { points } = scoreLevel(level, run.results);

  return (
    <div className="flex flex-1 flex-wrap items-center gap-x-6 gap-y-2">
      <p className="hidden md:block">
        Nivå {level.order}: {level.title}
      </p>
      <p className="sr-only">
        {handled} av {level.emails.length} mejl hanterade
      </p>
      <div aria-hidden="true" className="flex gap-1.5">
        {level.emails.map((email) => {
          const result = Object.hasOwn(run.results, email.id)
            ? run.results[email.id]
            : undefined;
          return (
            <span
              key={email.id}
              className={`size-4 rounded-full border-2 ${
                result
                  ? result.correct
                    ? "border-sjomarke bg-sjomarke"
                    : "border-flote bg-flote"
                  : email.id === openEmailId
                    ? "border-kardinal"
                    : "border-skum"
              }`}
            />
          );
        })}
      </div>
      <p className="ml-auto flex gap-4 text-kardinal">
        {openEmailId && (
          <span>
            <span aria-hidden="true">⚑ </span>
            <span className="sr-only">Flaggor: </span>
            {flagCount}
          </span>
        )}
        <span className="voice">{points.toLocaleString("sv-SE")} p</span>
      </p>
      <div className="text-sm">
        <ConfirmButton
          label="Avsluta nivån"
          question="Avsluta nivån? Resultatet sparas inte."
          confirmLabel="Ja, avsluta"
          cancelLabel="Spela vidare"
          needsConfirm={handled > 0}
          onConfirm={onLeave}
        />
      </div>
    </div>
  );
}
