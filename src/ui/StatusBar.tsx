/** The browser-like status bar showing where a link really leads. */
export function StatusBar({ href }: { href: string | null }) {
  if (!href) return null;
  return (
    <output
      aria-label="Länkadress"
      className="fixed bottom-0 left-0 z-20 max-w-[90vw] truncate rounded-tr-md bg-slate-800 px-2 py-1 font-mail text-xs text-white"
    >
      {href}
    </output>
  );
}
