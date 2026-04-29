'use client';

import { useState, useEffect, type ReactNode } from 'react';
import { Store } from '@/lib/store';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { FelicitationsProvider } from '@/contexts/FelicitationsContext';
import { useLanguage } from '@/contexts/LanguageContext';
import Navbar from './Navbar';
import MobileNav from './MobileNav';
import AISidebar from './AISidebar';
import Onboarding from './Onboarding';

function applyBodySettings() {
  const d = Store.getDiagnostics();
  const s = Store.getSettings();
  document.body.dataset.cbmode = d.colorBlindness === 'none' ? '' : d.colorBlindness;
  document.body.dataset.dyslexia = d.dyslexia ? 'true' : '';
  document.body.dataset.adhd = d.adhd ? 'true' : '';
  document.body.dataset.anxiety = d.anxiety ? 'true' : '';
  document.body.dataset.theme = s.darkMode ? 'dark' : 'light';
  document.body.dataset.season = s.seasonTheme === 'default' ? '' : (s.seasonTheme ?? '');
  document.body.dataset.colorTheme = s.colorTheme && s.colorTheme !== 'default' ? s.colorTheme : '';
}

function AppShellInner({ children }: { children: ReactNode }) {
  const { dict } = useLanguage();
  const [screenTimeWarning, setScreenTimeWarning] = useState(false);

  // Cloud sync — load from Convex on mount, flush on unload
  useEffect(() => {
    console.log('%c[EtudIrA] v2026.03.25', 'color:#6366f1;font-weight:bold;font-size:14px');
    Store.loadFromCloud();
    // Register service worker for PWA
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const handleBeforeUnload = () => Store.flushSync();
    const handleVisibility = () => { if (document.hidden) Store.flushSync(); };
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Session timer — accumulate study minutes on unmount / visibility change
  useEffect(() => {
    const startTime = Date.now();
    const handleVisibilityChange = () => {
      if (document.hidden) {
        const elapsed = Math.floor((Date.now() - startTime) / 60000);
        if (elapsed > 0) Store.updateDailyGoal(elapsed);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      const elapsed = Math.floor((Date.now() - startTime) / 60000);
      if (elapsed > 0) Store.updateDailyGoal(elapsed);
    };
  }, []);

  // Screen time warning — 25 min for ADHD, 45 min otherwise
  useEffect(() => {
    const isAdhd = Store.getDiagnostics().adhd;
    const limitMinutes = isAdhd ? 25 : 45;
    const dg = Store.getDailyGoal();
    const alreadyStudiedMs = dg.minutesStudied * 60 * 1000;
    const delay = Math.max(0, limitMinutes * 60 * 1000 - alreadyStudiedMs);
    const timer = setTimeout(() => setScreenTimeWarning(true), delay);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <Navbar />
      <MobileNav />
      <main className="pt-20 flex min-h-screen">
        <div className="flex-1 px-4 md:px-8 py-6 md:mr-80 pb-24 md:pb-6">
          {children}
        </div>
        <AISidebar />
      </main>
      {screenTimeWarning && (
        <div className="fixed bottom-20 md:bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 z-[70] bg-surface-container-high border border-outline-variant rounded-xl p-4 shadow-xl flex items-center gap-3">
          <span className="material-symbols-outlined text-secondary">schedule</span>
          <p className="text-sm text-on-surface flex-1">{dict.gamification.screenTimeMsg}</p>
          <button onClick={() => setScreenTimeWarning(false)} className="text-primary font-semibold text-sm whitespace-nowrap">
            {dict.gamification.takePause}
          </button>
        </div>
      )}
    </>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  useEffect(() => {
    console.log('%c[EtudIrA] v2026.03.21.3', 'color:#6366f1;font-weight:bold;font-size:14px');
    setOnboarded(Store.isOnboarded());
    applyBodySettings();
    document.addEventListener('settings-changed', applyBodySettings);
    return () => document.removeEventListener('settings-changed', applyBodySettings);
  }, []);

  return (
    <LanguageProvider>
      {onboarded === null ? (
        <div className="min-h-screen bg-surface flex items-center justify-center">
          <div className="w-12 h-12 rounded-xl bg-linear-to-br from-primary to-primary-container flex items-center justify-center text-white shadow-lg animate-pulse">
            <span className="material-symbols-outlined text-2xl">school</span>
          </div>
        </div>
      ) : !onboarded ? (
        <Onboarding onComplete={() => setOnboarded(true)} />
      ) : (
        <FelicitationsProvider>
          <AppShellInner>{children}</AppShellInner>
        </FelicitationsProvider>
      )}
    </LanguageProvider>
  );
}
