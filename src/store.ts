import { useEffect, useState, useSyncExternalStore } from 'react';
import type { AppState } from './types';
import { vytvorSeed } from './seed';
import { STORAGE_KEY, VERZE_STAVU } from './constants';

function nacti(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as AppState;
      if (s.verze === VERZE_STAVU) return s;
    }
  } catch {
    /* poškozená data → seed */
  }
  return vytvorSeed();
}

let stav: AppState = nacti();
const posluchaci = new Set<() => void>();

function uloz() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stav));
  } catch {
    /* plné úložiště – stav zůstává v paměti */
  }
}
uloz();

function oznam() {
  posluchaci.forEach((f) => f());
}

/**
 * Provede akci nad kopií stavu (transakčně) a vrátí její výsledek.
 * Synchronní – výsledek (např. chyba AI kontroly) je k dispozici hned.
 */
export function proved<T>(fn: (draft: AppState) => T): T {
  const draft = structuredClone(stav);
  const vysledek = fn(draft);
  stav = draft;
  uloz();
  oznam();
  return vysledek;
}

export function resetujData() {
  localStorage.removeItem(STORAGE_KEY);
  stav = vytvorSeed();
  uloz();
  oznam();
}

// Synchronizace mezi záložkami prohlížeče
window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY) {
    stav = nacti();
    oznam();
  }
});

export function useStav(): AppState {
  return useSyncExternalStore(
    (f) => {
      posluchaci.add(f);
      return () => posluchaci.delete(f);
    },
    () => stav,
  );
}

export function useNyni(intervalMs = 1000) {
  const [nyni, setNyni] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNyni(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return nyni;
}
