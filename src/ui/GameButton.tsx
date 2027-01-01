import type { ReactNode } from "react";

interface GameButtonProps {
  onClick: () => void;
  /** Kardinal is the default action, flote starts the game, skum is secondary. */
  tone?: "kardinal" | "flote" | "skum";
  children: ReactNode;
}

const TONES = {
  kardinal: "border-amber-600 bg-kardinal",
  flote: "border-red-800 bg-flote",
  skum: "border-slate-400 bg-skum",
};

/** The game's physical-looking button (docs/DESIGN.md, "Form och djup"). */
export function GameButton({
  onClick,
  tone = "kardinal",
  children,
}: GameButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-11 rounded-xl border-b-4 px-4 py-2 font-semibold text-black outline-offset-4 focus-visible:outline-white active:translate-y-0.5 active:border-b-2 ${TONES[tone]}`}
    >
      {children}
    </button>
  );
}
