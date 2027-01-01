import { Component, type ReactNode } from "react";
import { Footer } from "./Footer.tsx";
import { GameButton } from "./GameButton.tsx";

interface ErrorBoundaryProps {
  children: ReactNode;
}

/** Shows a way out instead of a blank page if rendering fails. */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex min-h-dvh flex-col text-white">
        <main
          role="alert"
          className="flex flex-1 flex-col items-center justify-center gap-4 p-4 text-center"
        >
          <h1 className="voice text-[31px]">Något gick fel</h1>
          <p>Ladda om sidan för att fortsätta. Sparade resultat finns kvar.</p>
          <GameButton onClick={() => window.location.reload()}>
            Ladda om
          </GameButton>
        </main>
        <Footer />
      </div>
    );
  }
}
