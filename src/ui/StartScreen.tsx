import { GameButton } from "./GameButton.tsx";

interface StartScreenProps {
  hasProgress: boolean;
  onPlay: () => void;
}

const STEPS = [
  ["Granska", "Välj avsändare, länkar och meningar för att se detaljerna."],
  ["Flagga", "Markera krokarna, alltså det som avslöjar ett bedrägeri."],
  ["Döm", "Avgör om mejlet är phishing eller äkta."],
] as const;

export function StartScreen({ hasProgress, onPlay }: StartScreenProps) {
  return (
    <div className="mx-auto grid max-w-4xl items-start gap-8 px-2 md:grid-cols-[1fr_16rem]">
      <div className="space-y-8 py-10 md:py-20">
        <div className="space-y-2">
          <h1 className="voice text-[39px] leading-none md:text-[61px]">
            Nätfiske
          </h1>
          <p className="text-xl">Hitta krokarna innan du nappar.</p>
        </div>
        <ol className="space-y-4">
          {STEPS.map(([title, text], index) => (
            <li key={title} className="flex gap-4">
              <span
                aria-hidden="true"
                className="voice w-6 shrink-0 text-[25px] leading-7 text-kardinal"
              >
                {index + 1}
              </span>
              <span>
                <strong className="block font-semibold">{title}</strong>
                {text}
              </span>
            </li>
          ))}
        </ol>
        <GameButton tone="flote" onClick={onPlay}>
          {hasProgress ? "Fortsätt spela" : "Börja spela"}
        </GameButton>
      </div>
      <Bait />
    </div>
  );
}

/** An envelope on a hook. It is lowered into place from T4.1. */
function Bait() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 420"
      className="-mt-4 hidden w-full md:block"
    >
      <path
        d="M100 0 V232 a22 22 0 0 1 -44 0 v-8"
        transform="translate(22 0)"
        className="fill-none stroke-skum"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <g transform="rotate(-6 100 300)">
        <rect
          x="20"
          y="244"
          width="160"
          height="108"
          rx="8"
          className="fill-white"
        />
        <path
          d="M24 250 L100 308 L176 250"
          className="fill-none stroke-sjo"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <circle cx="160" cy="332" r="9" className="fill-flote" />
      </g>
    </svg>
  );
}
