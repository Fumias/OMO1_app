import { Component, type ReactNode } from 'react';
import { RotateCcw, TriangleAlert } from 'lucide-react';
import { resetujData } from '../store';

/** Zachytí neočekávanou chybu vykreslení, aby aplikace neskončila prázdnou stránkou */
export class ChybovaHranice extends Component<{ children: ReactNode }, { chyba: boolean }> {
  state = { chyba: false };

  static getDerivedStateFromError() {
    return { chyba: true };
  }

  componentDidCatch(e: unknown) {
    // Do konzole jen obecná zpráva – žádná data stavu
    console.error('Neočekávaná chyba aplikace', e instanceof Error ? e.message : e);
  }

  render() {
    if (!this.state.chyba) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-6">
        <div className="max-w-md rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-zinc-200">
          <TriangleAlert className="mx-auto text-amber-500" size={32} />
          <h1 className="mt-3 text-lg font-semibold">Něco se pokazilo</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Aplikace narazila na neočekávanou chybu. Nejčastější příčinou jsou poškozená lokální data.
          </p>
          <button
            onClick={() => {
              resetujData();
              this.setState({ chyba: false });
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800"
          >
            <RotateCcw size={16} /> Obnovit výchozí data
          </button>
        </div>
      </div>
    );
  }
}
