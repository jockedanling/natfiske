import { SpikeEmail } from "./spike/SpikeEmail.tsx";

export function App() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900">
      <header className="p-4">
        <h1 className="text-2xl font-bold text-blue-700">Nätfiske</h1>
      </header>
      <main className="flex-1 px-4 pb-8">
        <SpikeEmail />
      </main>
      <footer className="border-t border-slate-200 p-4 text-center text-sm text-slate-600">
        Övningsspel: alla avsändare, företag och personer är påhittade.
      </footer>
    </div>
  );
}
