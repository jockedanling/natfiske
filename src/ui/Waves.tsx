const wave = (y: number, offset: number) => {
  let path = `M${-offset} ${y}`;
  for (let i = 0; i < 9; i += 1) path += " q50 -24 100 0 t100 0";
  return `${path} V80 H${-offset} Z`;
};

/** The sea at the bottom of the frame. Still for now; it moves from T4.1. */
export function Waves() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      className="block h-14 w-full"
    >
      <path d={wave(26, 0)} className="fill-sjo" />
      <path d={wave(50, 45)} className="fill-djuphav" />
    </svg>
  );
}
