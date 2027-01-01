import type { World } from "../engine/schema.ts";
import { KnownSenders } from "./KnownSenders.tsx";

/** Top of the mail client: whose inbox this is, and the known senders. */
export function MailToolbar({ world }: { world: World }) {
  const { player } = world;
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-4 py-2 lg:col-span-2">
      <div className="text-sm">
        <p>
          <span className="sr-only">Inloggad som </span>
          <strong className="font-semibold">{player.name}</strong>
          <span className="block text-[13px] text-slate-600 sm:inline sm:text-sm">
            {" "}
            {player.role}, {player.company}
          </span>
        </p>
        <p className="hidden text-[13px] text-slate-600 sm:block">
          {player.address}
        </p>
      </div>
      <KnownSenders world={world} />
    </div>
  );
}
