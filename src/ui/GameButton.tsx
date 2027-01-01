import type { ReactNode } from "react";

interface GameButtonProps {
  onClick: () => void;
  children: ReactNode;
}

/** The game's physical-looking button (docs/DESIGN.md, "Form och djup"). */
export function GameButton({ onClick, children }: GameButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-11 rounded-xl border-b-4 border-amber-600 bg-kardinal px-4 py-2 font-semibold text-black active:translate-y-0.5 active:border-b-2"
    >
      {children}
    </button>
  );
}
