import type { Stars as StarCount } from "../engine/scoring.ts";

export function Stars({ count }: { count: StarCount }) {
  return (
    <span className="text-kardinal">
      <span aria-hidden="true">
        {"★".repeat(count) + "☆".repeat(3 - count)}
      </span>
      <span className="sr-only">{count} av 3 stjärnor</span>
    </span>
  );
}
