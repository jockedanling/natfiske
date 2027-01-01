import { useEffect, useReducer } from "react";
import { content } from "./content/index.ts";
import {
  createGameReducer,
  initialGameState,
  type Action,
} from "./engine/gameReducer.ts";
import { allParts, toParts } from "./engine/parts.ts";
import { emptyProgress } from "./engine/progress.ts";
import { scoreLevel } from "./engine/scoring.ts";
import { EmailView } from "./ui/EmailView.tsx";
import { Feedback } from "./ui/Feedback.tsx";
import { Hud } from "./ui/Hud.tsx";
import { Inbox } from "./ui/Inbox.tsx";
import { Inspector } from "./ui/Inspector.tsx";
import { LevelResult } from "./ui/LevelResult.tsx";
import { Waves } from "./ui/Waves.tsx";

const reducer = createGameReducer(content);

// Until the start screen and level select exist (T2.8), the game opens
// directly in the first level.
const startFirstLevel: Action = {
  type: "startLevel",
  levelId: content.levels[0]?.id ?? "",
  progress: emptyProgress(),
};

export function App() {
  const [state, dispatch] = useReducer(reducer, initialGameState, (initial) =>
    reducer(initial, startFirstLevel),
  );
  const { screen, run, selectedPartId } = state;

  const level = content.levels.find(
    (candidate) => candidate.id === run?.levelId,
  );
  const openEmailId = "emailId" in screen ? screen.emailId : null;
  const email = level?.emails.find((candidate) => candidate.id === openEmailId);
  const result =
    email && run && screen.name === "feedback"
      ? run.results[email.id]
      : undefined;
  const flaggedPartIds = (email && run?.flags[email.id]) ?? [];
  const selectedPart =
    (email &&
      allParts(toParts(email)).find((part) => part.id === selectedPartId)) ??
    null;

  // A newly opened email or list starts at the top. Feedback instead moves
  // focus to its own heading, which scrolls it into view.
  useEffect(() => {
    if (screen.name !== "feedback") window.scrollTo(0, 0);
  }, [screen.name, openEmailId]);

  return (
    <div className="flex min-h-dvh flex-col text-white">
      <header className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 p-4">
        <h1 className="voice text-[25px]">Nätfiske</h1>
        {level && run && (
          <Hud level={level} run={run} openEmailId={openEmailId} />
        )}
      </header>

      <main
        className={`mx-auto w-full max-w-7xl flex-1 px-2 md:px-4 ${
          selectedPart ? "pb-72 md:pb-8" : "pb-8"
        }`}
      >
        {level && run && screen.name === "result" ? (
          <LevelResult
            result={scoreLevel(level, run.results)}
            onReplay={() => dispatch(startFirstLevel)}
          />
        ) : (
          level &&
          run && (
            <div className="flex flex-col gap-4 md:flex-row md:items-start">
              <div className="min-w-0 flex-1 overflow-clip rounded-[10px] bg-white font-mail text-black lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
                <div
                  className={`lg:border-r lg:border-slate-200 ${email ? "hidden lg:block" : ""}`}
                >
                  <Inbox
                    emails={level.emails}
                    results={run.results}
                    openEmailId={openEmailId}
                    onOpen={(emailId) =>
                      dispatch({ type: "openEmail", emailId })
                    }
                  />
                </div>
                {email ? (
                  <EmailView
                    key={email.id}
                    email={email}
                    flaggedPartIds={flaggedPartIds}
                    selectedPartId={selectedPartId}
                    locked={screen.name === "feedback"}
                    onSelect={(partId) =>
                      dispatch({ type: "selectPart", partId })
                    }
                    onVerdict={(verdict) =>
                      dispatch({ type: "submitVerdict", verdict })
                    }
                    onBack={() => dispatch({ type: "backToInbox" })}
                  />
                ) : (
                  <p className="hidden place-self-center p-8 text-slate-600 lg:block">
                    Välj ett mejl i inkorgen för att läsa det.
                  </p>
                )}
              </div>
              {email &&
                (result ? (
                  <Feedback
                    key={email.id}
                    email={email}
                    result={result}
                    onContinue={() => dispatch({ type: "closeFeedback" })}
                  />
                ) : (
                  <Inspector
                    part={selectedPart}
                    flagged={
                      selectedPart !== null &&
                      flaggedPartIds.includes(selectedPart.id)
                    }
                    onToggleFlag={(partId) =>
                      dispatch({ type: "toggleFlag", partId })
                    }
                    onClose={() =>
                      dispatch({ type: "selectPart", partId: null })
                    }
                  />
                ))}
            </div>
          )
        )}
      </main>

      <Waves />
      <footer className="p-4 pt-0 text-center text-sm text-skum">
        Övningsspel: alla avsändare, företag och personer är påhittade.
      </footer>
    </div>
  );
}
