import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { App } from "./App.tsx";
import { content } from "./content/index.ts";
import type { ProgressStorage } from "./engine/progress.ts";
import { ErrorBoundary } from "./ui/ErrorBoundary.tsx";

/** Just reading window.localStorage can throw, e.g. when Safari blocks it. */
const getStorage = (): ProgressStorage | undefined => {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
};

const root = document.getElementById("root");
if (!root) {
  throw new Error("Root element #root not found");
}

createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <App content={content} storage={getStorage()} />
    </ErrorBoundary>
  </StrictMode>,
);
