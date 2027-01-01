import { useRef } from "react";
import type { World } from "../engine/schema.ts";

/**
 * The game world's real domains and addresses, to compare senders and links
 * with (F11). A native modal dialog handles Escape and keeps focus inside.
 */
export function KnownSenders({ world }: { world: World }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className="min-h-11 shrink-0 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium hover:bg-slate-100"
      >
        Kända avsändare
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="known-senders-title"
        className="m-auto max-h-[85dvh] w-[min(34rem,calc(100vw-1rem))] overflow-y-auto rounded-[10px] bg-white p-4 text-black backdrop:bg-djuphav/80"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="known-senders-title" className="text-xl font-semibold">
            Kända avsändare
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 rounded-md px-3 text-sm font-medium text-sjo hover:bg-slate-100"
          >
            Stäng
          </button>
        </div>
        <p className="text-sm text-slate-600">
          Jämför med adresserna i mejlet. Riktiga mejl och länkar använder exakt
          de här domänerna.
        </p>
        <h3 className="mt-4 font-semibold">Företag och myndigheter</h3>
        <ul>
          {world.companies.map((company) => (
            <Sender
              key={company.domain}
              name={company.name}
              about={company.description}
              address={company.domain}
            />
          ))}
        </ul>
        <h3 className="mt-4 font-semibold">Dina kollegor</h3>
        <ul>
          {world.contacts.map((contact) => (
            <Sender
              key={contact.address}
              name={contact.name}
              about={contact.role}
              address={contact.address}
            />
          ))}
        </ul>
      </dialog>
    </>
  );
}

function Sender({
  name,
  about,
  address,
}: {
  name: string;
  about: string;
  address: string;
}) {
  return (
    <li className="border-b border-slate-200 py-2 sm:flex sm:items-baseline sm:justify-between sm:gap-4">
      <span>
        <span className="block font-medium">{name}</span>
        <span className="block text-sm text-slate-600">{about}</span>
      </span>
      <span className="text-sm font-semibold break-all">{address}</span>
    </li>
  );
}
