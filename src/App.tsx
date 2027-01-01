import { useEffect, useReducer, useRef, useState } from "react";
import { createGameReducer, initialGameState } from "./engine/gameReducer.ts";
import { allParts, toParts } from "./engine/parts.ts";
import {
  isUnlocked,
  loadProgress,
  mergeLevelResult,
  resetProgress,
  saveLevelResult,
  type ProgressStorage,
} from "./engine/progress.ts";
import type { Content } from "./engine/schema.ts";
import { scoreLevel } from "./engine/scoring.ts";
import { EmailView } from "./ui/EmailView.tsx";
import { Feedback } from "./ui/Feedback.tsx";
import { Footer } from "./ui/Footer.tsx";
import { Hud } from "./ui/Hud.tsx";
import { Inbox } from "./ui/Inbox.tsx";
import { Inspector } from "./ui/Inspector.tsx";
import { LevelResult } from "./ui/LevelResult.tsx";
import { LevelSelect } from "./ui/LevelSelect.tsx";
import { MailToolbar } from "./ui/MailToolbar.tsx";
import { StartScreen } from "./ui/StartScreen.tsx";
import { Waves } from "./ui/Waves.tsx";

interface AppProps {
  content: Content;
  storage: ProgressStorage | undefined;
}

export function App({ content, storage }: AppProps) {
  const [reducer] = useState(() => createGameReducer(content));
  const [state, dispatch] = useReducer(reducer, initialGameState);
  const [progress, setProgress] = useState(() => loadProgress(storage));
  const { screen, run, selectedPartId } = state;
  const { levels } = content;

  const level = levels.find((candidate) => candidate.id === run?.levelId);
  const openEmailId = "emailId" in screen ? screen.emailId : null;
  const email = level?.emails.find((candidate) => candidate.id === openEmailId);
  const emailResult =
    email && run && screen.name === "feedback"
      ? run.results[email.id]
      : undefined;
  const flaggedPartIds = (email && run?.flags[email.id]) ?? [];
  const selectedPart =
    (email &&
      allParts(toParts(email)).find((part) => part.id === selectedPartId)) ??
    null;

  // Save each finished run once, when its result is shown.
  const savedRun = useRef<typeof run>(null);
  useEffect(() => {
    if (screen.name !== "result" || !run || !level) return;
    if (savedRun.current === run) return;
    savedRun.current = run;
    setProgress(
      saveLevelResult(storage, progress, scoreLevel(level, run.results)),
    );
  }, [screen.name, run, level, storage, progress]);

  // A new screen or email starts at the top. Feedback instead moves focus to
  // its own heading, which scrolls it into view.
  useEffect(() => {
    if (screen.name !== "feedback") window.scrollTo(0, 0);
  }, [screen.name, openEmailId]);

  const startLevel = (levelId: string) =>
    dispatch({ type: "startLevel", levelId, progress });
  const goToLevels = () => dispatch({ type: "goToLevels" });

  const renderScreen = () => {
    if (screen.name === "start") {
      const firstLevel = levels[0];
      const hasProgress = Object.keys(progress.levels).length > 0;
      return (
        <StartScreen
          hasProgress={hasProgress}
          onPlay={() =>
            hasProgress || !firstLevel
              ? goToLevels()
              : startLevel(firstLevel.id)
          }
        />
      );
    }
    if (screen.name === "levels" || !level || !run) {
      return (
        <LevelSelect
          levels={levels}
          progress={progress}
          onStart={startLevel}
          onReset={() => setProgress(resetProgress(storage))}
          onBack={() => dispatch({ type: "goToStart" })}
        />
      );
    }
    if (screen.name === "result") {
      const result = scoreLevel(level, run.results);
      const nextLevel = levels.find(({ order }) => order === level.order + 1);
      return (
        <LevelResult
          result={result}
          nextLevel={nextLevel}
          nextUnlocked={
            nextLevel !== undefined &&
            isUnlocked(mergeLevelResult(progress, result), levels, nextLevel.id)
          }
          onNext={startLevel}
          onReplay={() => startLevel(level.id)}
          onLevels={goToLevels}
        />
      );
    }
    return (
      <div className="flex flex-col gap-4 md:flex-row md:items-start">
        <div className="min-w-0 flex-1 overflow-clip rounded-[10px] bg-white font-mail text-black lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
          <MailToolbar world={content.world} />
          <div
            className={`lg:border-r lg:border-slate-200 ${email ? "hidden lg:block" : ""}`}
          >
            <Inbox
              emails={level.emails}
              results={run.results}
              openEmailId={openEmailId}
              onOpen={(emailId) => dispatch({ type: "openEmail", emailId })}
            />
          </div>
          {email ? (
            <EmailView
              key={email.id}
              email={email}
              flaggedPartIds={flaggedPartIds}
              selectedPartId={selectedPartId}
              result={emailResult}
              onSelect={(partId) => dispatch({ type: "selectPart", partId })}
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
          (emailResult ? (
            <Feedback
              key={email.id}
              email={email}
              result={emailResult}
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
              onClose={() => dispatch({ type: "selectPart", partId: null })}
            />
          ))}
      </div>
    );
  };

  return (
    <div className="flex min-h-dvh flex-col text-white">
      {/* The start screen has its own, larger title. */}
      {screen.name !== "start" && (
        <header className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 p-4">
          <h1 className="voice text-[25px]">Nätfiske</h1>
          {level && run && screen.name !== "result" && (
            <Hud
              key={level.id}
              level={level}
              run={run}
              openEmailId={openEmailId}
              onLeave={goToLevels}
            />
          )}
        </header>
      )}
      <main
        className={`mx-auto w-full max-w-7xl flex-1 px-2 md:px-4 ${
          selectedPart ? "pb-72 md:pb-8" : "pb-8"
        }`}
      >
        {renderScreen()}
      </main>
      <Waves />
      <Footer />
    </div>
  );
}
