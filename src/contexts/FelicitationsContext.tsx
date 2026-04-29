'use client';

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { Store } from '@/lib/store';
import SeasonAnimation from '@/components/SeasonAnimations';

interface FelicitationsState {
  amount: number;
  label: string;
  visible: boolean;
}

interface FelicitationsContextValue {
  showFelicitations: (amount: number, label: string) => void;
}

const FelicitationsContext = createContext<FelicitationsContextValue | null>(null);

export function FelicitationsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<FelicitationsState>({ amount: 0, label: '', visible: false });
  const [animKey, setAnimKey] = useState(0);
  const [animTheme, setAnimTheme] = useState<string | null>(null);

  const showFelicitations = useCallback((amount: number, label: string) => {
    setState({ amount, label, visible: true });
    const seasonTheme = Store.getSettings().seasonTheme ?? 'default';
    setAnimTheme(seasonTheme);
    setAnimKey(k => k + 1);
    setTimeout(() => setState(s => ({ ...s, visible: false })), 3000);
  }, []);

  return (
    <FelicitationsContext.Provider value={{ showFelicitations }}>
      {children}
      {animTheme !== null && (
        <SeasonAnimation key={animKey} theme={animTheme} onComplete={() => setAnimTheme(null)} />
      )}
      {state.visible && (
        <div className="fixed bottom-32 left-1/2 z-210 felicitations-animate pointer-events-none">
          <div className="bg-inverse-surface text-inverse-on-surface px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3">
            <span className="text-2xl">🎉</span>
            <div>
              <p className="font-bold text-lg">+{state.amount} XP</p>
              <p className="text-sm opacity-80">{state.label}</p>
            </div>
          </div>
        </div>
      )}
    </FelicitationsContext.Provider>
  );
}

export function useFelicitations() {
  const ctx = useContext(FelicitationsContext);
  if (!ctx) throw new Error('useFelicitations must be used within FelicitationsProvider');
  return ctx;
}
