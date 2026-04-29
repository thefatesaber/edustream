'use client';

import { useState, useMemo } from 'react';
import { Store } from '@/lib/store';
import type { Course, ScheduleEvent, Deadline, OmnivoxDocument } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';

type SyncedData = {
  courses: Course[];
  events: ScheduleEvent[];
  deadlines: Deadline[];
  documents: OmnivoxDocument[];
  studentName?: string;
};

/* ── Sync phases mapped to backend status messages ── */
const SYNC_PHASES = [
  { id: 'connect',   icon: 'wifi',           label: 'Connexion à Omnivox',           patterns: ['Démarrage', 'Connexion à Omnivox', 'Vérification', 'Session valide'] },
  { id: 'mfa',       icon: 'security',       label: 'Authentification MFA',          patterns: ['MFA'] },
  { id: 'schedule',  icon: 'calendar_month', label: 'Récupération de l\'horaire',    patterns: ['horaire', 'Analyse des liens'] },
  { id: 'evals',     icon: 'assignment',     label: 'Récupération des évaluations',  patterns: ['évaluations'] },
  { id: 'documents', icon: 'description',    label: 'Récupération des documents',    patterns: ['Navigation vers Léa', 'documents Léa'] },
  { id: 'download',  icon: 'download',       label: 'Téléchargement des PDF',        patterns: ['Téléchargement'] },
  { id: 'parse',     icon: 'auto_awesome',   label: 'Extraction des données',        patterns: ['Extraction'] },
] as const;

function getActivePhaseIndex(msg: string): number {
  if (!msg) return 0;
  for (let i = SYNC_PHASES.length - 1; i >= 0; i--) {
    if (SYNC_PHASES[i].patterns.some(p => msg.includes(p))) return i;
  }
  return 0;
}

export default function Onboarding({ onComplete }: { onComplete: () => void }) {
  const { dict, lang } = useLanguage();

  // Step 0: identity, Step 1: preferences
  const [step, setStep] = useState(0);

  // Login flow for returning users
  const [showLogin, setShowLogin] = useState(false);
  const [loginMatricule, setLoginMatricule] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Identity fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Preferences
  const [style, setStyle] = useState('visual');
  const [goal, setGoal] = useState(15);

  // Omnivox inline state
  const [showOmnivox, setShowOmnivox] = useState(false);
  const [matricule, setMatricule] = useState('');
  const [omPassword, setOmPassword] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState('');
  const [syncError, setSyncError] = useState('');
  const [syncedData, setSyncedData] = useState<SyncedData | null>(null);

  // Import selection (shown after sync success)
  const [importCourses, setImportCourses] = useState(true);
  const [importEvents, setImportEvents] = useState(true);
  const [importDeadlines, setImportDeadlines] = useState(true);
  const [importDocuments, setImportDocuments] = useState(true);

  // MFA inline state
  const [mfaScreenshotUrl, setMfaScreenshotUrl] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaSubmitting, setMfaSubmitting] = useState(false);
  const [mfaSessionId, setMfaSessionId] = useState<string | null>(null);

  // Loading progress
  const [completedPhases, setCompletedPhases] = useState<Set<number>>(new Set());
  const activePhaseIndex = useMemo(() => getActivePhaseIndex(syncStatusMsg), [syncStatusMsg]);
  const progressPercent = syncing
    ? Math.round(((activePhaseIndex + 0.5) / SYNC_PHASES.length) * 100)
    : syncedData ? 100 : 0;

  const learningStyles = [
    { value: 'visual',      label: dict.onboarding.styleVisual,   icon: 'visibility' },
    { value: 'auditory',    label: dict.onboarding.styleAuditory,  icon: 'headphones' },
    { value: 'kinesthetic', label: dict.onboarding.styleHandsOn,   icon: 'touch_app' },
    { value: 'reading',     label: dict.onboarding.styleReading,   icon: 'menu_book' },
  ];

  const syncOmnivox = async () => {
    if (!matricule.trim() || !omPassword.trim()) return;
    setSyncing(true);
    setSyncError('');
    setSyncStatusMsg('Démarrage…');
    setCompletedPhases(new Set());

    // Log omnivox-service version
    try {
      const hRes = await fetch('/api/omnivox/health');
      if (hRes.ok) {
        const h = await hRes.json();
        console.log('%c[omnivox-service] ' + (h.version || 'unknown'), 'color:#10b981;font-weight:bold;font-size:14px');
      }
    } catch { /* ignore */ }

    try {
      const startRes = await fetch('/api/omnivox/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matricule, password: omPassword }),
      });
      const startData = await startRes.json() as { sessionId?: string; error?: string };
      if (!startRes.ok || !startData.sessionId) {
        setSyncError(startData.error ?? 'Erreur serveur.');
        setSyncing(false);
        return;
      }

      setMfaSessionId(startData.sessionId!);

      const poll = async (sessionId: string): Promise<void> => {
        const res = await fetch(`/api/omnivox/status/${sessionId}`);
        const status = await res.json() as {
          status: string; message: string;
          data?: { courses: Course[]; events: ScheduleEvent[]; deadlines: Deadline[]; documents: OmnivoxDocument[]; studentName?: string };
          error?: string;
          hasMfaScreenshot?: boolean;
        };
        const msg = status.message ?? '';
        setSyncStatusMsg(msg);

        // Fetch MFA screenshot when available
        if (status.status === 'mfa_pending' && status.hasMfaScreenshot) {
          setMfaScreenshotUrl(`/api/omnivox/mfa/${sessionId}?t=${Date.now()}`);
        } else {
          setMfaScreenshotUrl(null);
        }

        // Mark prior phases as completed
        const currentIdx = getActivePhaseIndex(msg);
        setCompletedPhases(prev => {
          const next = new Set(prev);
          for (let i = 0; i < currentIdx; i++) next.add(i);
          return next;
        });

        if (status.status === 'error') {
          setSyncError(status.error ?? 'Erreur de synchronisation.');
          setSyncing(false);
          setMfaScreenshotUrl(null);
          setMfaSessionId(null);
          return;
        }
        if (status.status === 'complete' && status.data) {
          // Mark all phases done
          setCompletedPhases(new Set(SYNC_PHASES.map((_, i) => i)));
          setSyncedData(status.data);
          if (status.data.studentName) setName(status.data.studentName);
          setEmail(`${matricule}@cstj.qc.ca`);
          setSyncing(false);
          setMfaScreenshotUrl(null);
          setMfaSessionId(null);
          return;
        }
        setTimeout(() => poll(sessionId), 2000);
      };

      setTimeout(() => poll(startData.sessionId!), 1500);
    } catch {
      setSyncError('Impossible de contacter le serveur.');
      setSyncing(false);
    }
  };

  const submitMfaCode = async () => {
    if (!mfaCode.trim() || !mfaSessionId) return;
    setMfaSubmitting(true);
    try {
      await fetch(`/api/omnivox/mfa/${mfaSessionId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: mfaCode.trim() }),
      });
      setMfaCode('');
    } catch { /* ignore */ }
    setMfaSubmitting(false);
  };

  const handleLogin = async () => {
    if (!loginMatricule.trim() || !loginPassword.trim()) return;
    setLoginLoading(true);
    setLoginError('');
    try {
      const identifier = loginMatricule.trim();
      const isEmail = identifier.includes('@');
      const res = await fetch('/api/db/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          matricule: !isEmail ? identifier : undefined,
          email: isEmail ? identifier : undefined,
          password: loginPassword,
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        setLoginError(result.error || 'Erreur de connexion');
        setLoginLoading(false);
        return;
      }
      // Restore data from cloud
      Store.reset();
      const restoredMatricule = result.matricule || (!isEmail ? identifier : '');
      if (result.data) {
        const data = { ...result.data, settings: { ...result.data.settings, password: loginPassword, matricule: restoredMatricule } };
        localStorage.setItem('edustream_data', JSON.stringify(data));
      } else {
        Store.updateSettings({ matricule: restoredMatricule, password: loginPassword, userName: result.displayName || '', userEmail: isEmail ? identifier : '' });
      }
      Store.setOnboarded();
      onComplete();
    } catch {
      setLoginError('Impossible de contacter le serveur');
      setLoginLoading(false);
    }
  };

  const handleComplete = async () => {
    const userMatricule = matricule.trim() || '';
    Store.pauseSync();
    Store.reset();
    Store.updateSettings({ userName: name, userEmail: email, password, matricule: userMatricule, learningStyle: style, studyGoal: goal });
    if (syncedData) {
      if (importCourses   && syncedData.courses.length)    Store.set('courses',   syncedData.courses);
      if (importEvents    && syncedData.events.length)     Store.set('events',    syncedData.events);
      if (importDeadlines && syncedData.deadlines.length)  Store.set('deadlines', syncedData.deadlines);
      if (importDocuments && syncedData.documents?.length) Store.set('documents', syncedData.documents);
    }
    // Register in Convex (by matricule if Omnivox, by email otherwise)
    const userId = userMatricule || email;
    if (userId) {
      try {
        const regRes = await fetch('/api/db/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            matricule: userMatricule || null,
            email: email || null,
            password,
            displayName: name,
            avatar: '',
          }),
        });
        const regData = await regRes.json();
        if (!regRes.ok && regRes.status !== 409) console.warn('Register failed:', regData.error);
      } catch (err) { console.warn('Register offline:', err); }
      // Always sync after register (even if 409 = already exists)
      Store.resumeSync();
      await Store._doSync();
    }
    Store.resumeSync();
    Store.setOnboarded();
    onComplete();
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">

        {/* Header */}
        <div className="bg-linear-to-br from-primary to-primary-container p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-white text-4xl">school</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white font-[family-name:var(--font-headline)] tracking-tight">
            {dict.onboarding.title}
          </h1>
          <p className="text-white/70 text-sm mt-2">
            {step === 0 ? dict.onboarding.step0Subtitle : dict.onboarding.step1Subtitle}
          </p>
          <div className="flex gap-2 justify-center mt-6">
            {[0, 1].map(i => (
              <div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? 'w-8 bg-white' : 'w-4 bg-white/30'}`} />
            ))}
          </div>
        </div>

        {/* ── Step 0: Identity ── */}
        {step === 0 && (
          <div className="p-8 space-y-5">

            {showLogin ? (
              /* ── Returning user login ── */
              <div className="space-y-4">
                <div className="text-center space-y-1">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                    <span className="material-symbols-outlined text-primary text-xl">login</span>
                  </div>
                  <p className="font-bold text-on-surface text-sm">{lang === 'fr' ? 'Connexion' : 'Login'}</p>
                  <p className="text-xs text-on-surface-variant">{lang === 'fr' ? 'Entrez votre matricule ou email' : 'Enter your matricule or email'}</p>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{lang === 'fr' ? 'Matricule ou Email' : 'Matricule or Email'}</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg">person</span>
                    <input value={loginMatricule} onChange={e => setLoginMatricule(e.target.value)} className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-lg p-3 pl-10 text-on-surface" placeholder="0786303 ou email@example.com" autoFocus />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{lang === 'fr' ? 'Mot de passe' : 'Password'}</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg">lock</span>
                    <input value={loginPassword} onChange={e => setLoginPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleLogin()} type="password" className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-lg p-3 pl-10 text-on-surface" placeholder="••••••••" />
                  </div>
                </div>
                {loginError && <p className="text-xs text-error font-medium">{loginError}</p>}
                <button onClick={handleLogin} disabled={!loginMatricule.trim() || !loginPassword.trim() || loginLoading} className="w-full py-3.5 bg-primary text-on-primary rounded-xl font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed">
                  {loginLoading ? (
                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3V4a10 10 0 100 20v-2a8 8 0 01-8-8z" /></svg>
                  ) : (
                    <>{lang === 'fr' ? 'Se connecter' : 'Login'}</>
                  )}
                </button>
                <button onClick={() => { setShowLogin(false); setLoginError(''); }} className="w-full py-3 bg-surface-container-high text-on-surface rounded-xl font-semibold text-sm hover:bg-surface-container-highest transition-colors">
                  {lang === 'fr' ? 'Retour' : 'Back'}
                </button>
              </div>
            ) : !showOmnivox ? (
              /* ── Collapsed: Omnivox button + OR + manual fields ── */
              <>
                {/* Returning user button */}
                <button
                  onClick={() => setShowLogin(true)}
                  className="w-full flex items-center justify-center gap-3 py-3 border-2 border-primary/30 rounded-xl font-semibold text-sm text-primary hover:bg-primary/5 transition-all active:scale-[0.98]"
                >
                  <span className="material-symbols-outlined text-lg">login</span>
                  {lang === 'fr' ? 'Déjà un compte ? Se connecter' : 'Already have an account? Login'}
                </button>

                {/* OR divider */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-outline-variant/30" />
                  <span className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{lang === 'fr' ? 'nouveau compte' : 'new account'}</span>
                  <div className="flex-1 h-px bg-outline-variant/30" />
                </div>

                {/* Omnivox primary button */}
                <button
                  onClick={() => setShowOmnivox(true)}
                  className="w-full flex items-center justify-center gap-3 py-3.5 border-2 border-outline-variant/40 rounded-xl font-semibold text-sm text-on-surface hover:border-primary hover:bg-primary/5 transition-all active:scale-[0.98]"
                >
                  <span className="material-symbols-outlined text-primary text-xl">school</span>
                  Se connecter avec Omnivox
                </button>

                {/* OR divider */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-outline-variant/30" />
                  <span className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">ou</span>
                  <div className="flex-1 h-px bg-outline-variant/30" />
                </div>

                {/* Manual fields */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.onboarding.fullName}</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg">person</span>
                    <input
                      value={name}
                      onChange={e => setName(e.target.value)}
                      className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-lg p-3 pl-10 text-on-surface"
                      placeholder="Alex Rodriguez"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.onboarding.emailAddress}</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg">mail</span>
                    <input
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      type="email"
                      className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-lg p-3 pl-10 text-on-surface"
                      placeholder="alex@university.edu"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{lang === 'fr' ? 'Mot de passe' : 'Password'}</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg">lock</span>
                    <input
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      type="password"
                      className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-lg p-3 pl-10 text-on-surface"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{lang === 'fr' ? 'Confirmer le mot de passe' : 'Confirm password'}</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg">lock</span>
                    <input
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      type="password"
                      className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-lg p-3 pl-10 text-on-surface"
                      placeholder="••••••••"
                    />
                  </div>
                  {password && confirmPassword && password !== confirmPassword && (
                    <p className="text-xs text-error font-medium mt-1">{lang === 'fr' ? 'Les mots de passe ne correspondent pas' : 'Passwords do not match'}</p>
                  )}
                </div>

                <button
                  onClick={() => setStep(1)}
                  disabled={!name.trim() || !password || password !== confirmPassword}
                  className="w-full py-3.5 bg-on-surface text-surface rounded-xl font-semibold text-sm hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {dict.common.continue}
                </button>
              </>
            ) : syncing ? (
              /* ── Loading screen: sync in progress ── */
              <>
                <div className="space-y-5">
                  {/* MFA inline view — show the Omnivox MFA page screenshot */}
                  {mfaScreenshotUrl ? (
                    <div className="space-y-4">
                      <div className="text-center space-y-1">
                        <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center mx-auto">
                          <span className="material-symbols-outlined text-amber-600 text-xl">security</span>
                        </div>
                        <p className="font-bold text-on-surface text-sm">Authentification requise</p>
                        <p className="text-xs text-on-surface-variant">
                          Complétez la vérification ci-dessous (approuvez sur votre appareil ou entrez le code).
                        </p>
                      </div>

                      {/* Live screenshot of the MFA page */}
                      <div className="rounded-xl overflow-hidden border-2 border-outline-variant/30 bg-surface-container-low">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={mfaScreenshotUrl}
                          alt="Page d'authentification Omnivox"
                          className="w-full h-auto"
                        />
                      </div>

                      {/* Optional MFA code input */}
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                          Code de vérification (si requis)
                        </label>
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg">pin</span>
                            <input
                              value={mfaCode}
                              onChange={e => setMfaCode(e.target.value)}
                              onKeyDown={e => e.key === 'Enter' && submitMfaCode()}
                              className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-lg p-3 pl-10 text-on-surface font-mono text-lg tracking-widest"
                              placeholder="000000"
                              autoComplete="one-time-code"
                              inputMode="numeric"
                              maxLength={8}
                            />
                          </div>
                          <button
                            onClick={submitMfaCode}
                            disabled={!mfaCode.trim() || mfaSubmitting}
                            className="px-4 py-3 bg-primary text-on-primary rounded-lg font-semibold text-sm hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <span className="material-symbols-outlined text-sm">send</span>
                          </button>
                        </div>
                        <p className="text-[11px] text-on-surface-variant">
                          Si l&apos;authentification est par notification push, approuvez-la sur votre appareil.
                        </p>
                      </div>
                    </div>
                  ) : (
                    /* Regular progress display (non-MFA phases) */
                    <>
                      <div className="text-center space-y-2">
                        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                          <svg className="animate-spin h-7 w-7 text-primary" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3V4a10 10 0 100 20v-2a8 8 0 01-8-8z" />
                          </svg>
                        </div>
                        <p className="font-bold text-on-surface text-sm">Synchronisation en cours</p>
                        <p className="text-xs text-on-surface-variant">Importation de vos données Omnivox...</p>
                      </div>

                      {/* Progress bar */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[11px] text-on-surface-variant font-medium">
                          <span>{syncStatusMsg || 'Démarrage...'}</span>
                          <span>{progressPercent}%</span>
                        </div>
                        <div className="w-full h-2 bg-surface-container-low rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all duration-700 ease-out"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Step list */}
                  <div className="space-y-1">
                    {SYNC_PHASES.map((phase, i) => {
                      const done = completedPhases.has(i);
                      const active = i === activePhaseIndex && !done;
                      return (
                        <div
                          key={phase.id}
                          className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-300 ${
                            active ? 'bg-primary/5' : ''
                          }`}
                        >
                          {done ? (
                            <span className="material-symbols-outlined text-lg text-emerald-500">check_circle</span>
                          ) : active ? (
                            <svg className="animate-spin h-[18px] w-[18px] text-primary shrink-0" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3V4a10 10 0 100 20v-2a8 8 0 01-8-8z" />
                            </svg>
                          ) : (
                            <span className="material-symbols-outlined text-lg text-outline/40">radio_button_unchecked</span>
                          )}
                          <span className={`material-symbols-outlined text-base ${done ? 'text-emerald-500' : active ? 'text-primary' : 'text-outline/40'}`}>
                            {phase.icon}
                          </span>
                          <span className={`text-sm font-medium ${done ? 'text-on-surface-variant' : active ? 'text-on-surface' : 'text-outline/50'}`}>
                            {phase.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {syncError && <p className="text-xs text-error font-medium text-center">{syncError}</p>}
                </div>
              </>
            ) : (
              /* ── Expanded: Omnivox login/results ── */
              <>
                {syncedData ? (
                  /* Success — import checklist */
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 pb-1">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-emerald-600 text-xl">check_circle</span>
                      </div>
                      <div>
                        <p className="font-bold text-on-surface text-sm">Connecté à Omnivox !</p>
                        <p className="text-xs text-on-surface-variant">Sélectionnez ce que vous souhaitez importer.</p>
                      </div>
                    </div>
                    {([
                      { key: 'courses',   label: 'cours',               icon: 'school',         count: syncedData.courses.length,   checked: importCourses,   toggle: () => setImportCourses(v => !v) },
                      { key: 'events',    label: 'périodes d\'horaire',  icon: 'calendar_month', count: syncedData.events.length,    checked: importEvents,    toggle: () => setImportEvents(v => !v) },
                      { key: 'deadlines',  label: 'travaux / évaluations', icon: 'assignment',    count: syncedData.deadlines.length,           checked: importDeadlines,  toggle: () => setImportDeadlines(v => !v) },
                      { key: 'documents',  label: 'documents Léa',          icon: 'description',   count: syncedData.documents?.length ?? 0,     checked: importDocuments,  toggle: () => setImportDocuments(v => !v) },
                    ] as const).map(item => {
                      const disabled = item.count === 0;
                      return (
                        <button
                          key={item.key}
                          onClick={disabled ? undefined : item.toggle}
                          disabled={disabled}
                          className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${
                            disabled
                              ? 'border-outline-variant/20 bg-surface-container-low opacity-40 cursor-not-allowed'
                              : item.checked
                                ? 'border-primary bg-primary/5'
                                : 'border-outline-variant/30 bg-surface-container-low hover:border-outline-variant'
                          }`}
                        >
                          <span className={`material-symbols-outlined text-xl ${disabled ? 'text-outline' : item.checked ? 'text-primary' : 'text-outline'}`}>{item.icon}</span>
                          <span className={`flex-1 text-sm font-semibold ${item.checked && !disabled ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                            {item.count} {item.label}
                          </span>
                          <span className={`material-symbols-outlined text-xl ${item.checked && !disabled ? 'text-primary' : 'text-outline'}`}>
                            {item.checked && !disabled ? 'check_box' : 'check_box_outline_blank'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">No. DA (Matricule)</label>
                      <div className="relative">
                        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg">badge</span>
                        <input
                          value={matricule}
                          onChange={e => setMatricule(e.target.value)}
                          className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-lg p-3 pl-10 text-on-surface"
                          placeholder="0786303"
                          autoComplete="username"
                          autoFocus
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Mot de passe Omnivox</label>
                      <div className="relative">
                        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg">lock</span>
                        <input
                          value={omPassword}
                          onChange={e => setOmPassword(e.target.value)}
                          type="password"
                          className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-lg p-3 pl-10 text-on-surface"
                          placeholder="••••••••"
                          autoComplete="current-password"
                        />
                      </div>
                      <p className="text-[11px] text-on-surface-variant">Votre mot de passe n&apos;est jamais stocké.</p>
                    </div>

                    {syncError && <p className="text-xs text-error font-medium">{syncError}</p>}

                    <button
                      onClick={syncOmnivox}
                      disabled={!matricule.trim() || !omPassword.trim()}
                      className="w-full py-3.5 bg-primary text-on-primary rounded-xl font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <span className="material-symbols-outlined text-sm">sync</span>
                      Se connecter à Omnivox
                    </button>
                  </>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={() => { setShowOmnivox(false); setSyncError(''); }}
                    className="flex-1 py-3 bg-surface-container-high text-on-surface rounded-xl font-semibold text-sm hover:bg-surface-container-highest transition-colors"
                  >
                    Retour
                  </button>
                  {syncedData && (
                    <button
                      onClick={() => setStep(1)}
                      className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-all active:scale-[0.98]"
                    >
                      Valider
                      <span className="material-symbols-outlined text-sm">arrow_forward</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* ── Step 1: Preferences ── */}
        {step === 1 && (
          <div className="p-8 space-y-6">
            <div className="space-y-3">
              <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.onboarding.howLearnBest}</label>
              <div className="grid grid-cols-2 gap-3">
                {learningStyles.map(ls => (
                  <button
                    key={ls.value}
                    onClick={() => setStyle(ls.value)}
                    className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                      style === ls.value
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-outline-variant/30 text-on-surface-variant hover:border-outline-variant'
                    }`}
                  >
                    <span className="material-symbols-outlined text-2xl">{ls.icon}</span>
                    <span className="text-sm font-semibold">{ls.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.onboarding.weeklyGoal}</label>
              <div className="flex items-center gap-4">
                <input
                  type="range" min={1} max={40} value={goal}
                  onChange={e => setGoal(parseInt(e.target.value))}
                  className="flex-1 accent-primary"
                />
                <div className="bg-surface-container-low rounded-lg px-4 py-2 text-center min-w-[72px]">
                  <span className="text-xl font-bold text-primary">{goal}</span>
                  <span className="text-xs text-on-surface-variant block">{dict.onboarding.hrsWeek}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setStep(0)}
                className="flex-1 py-3.5 bg-surface-container-high text-on-surface rounded-lg font-semibold text-sm hover:bg-surface-container-highest transition-colors"
              >
                {dict.common.back}
              </button>
              <button
                onClick={handleComplete}
                className="flex-1 py-3.5 bg-primary text-on-primary rounded-lg font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-all active:scale-[0.98]"
              >
                {dict.common.getStarted}
                <span className="material-symbols-outlined text-sm">rocket_launch</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
