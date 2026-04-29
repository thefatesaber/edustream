'use client';

import { useState, useEffect } from 'react';
import { Store } from '@/lib/store';
import type { Settings, Course, ScheduleEvent, Deadline, Diagnostics, OmnivoxDocument } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Lang } from '@/lib/i18n';
import AvatarPicker from '@/components/AvatarPicker';
import Modal from '@/components/Modal';
import ThemePicker from '@/components/ThemePicker';

const SYNC_TS_KEY = 'edustream_omnivox_synced_at';

/* ─── Card wrapper ─── */
function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-surface-container-lowest rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_24px_rgba(0,0,0,0.04)] border border-outline-variant/30 ${className}`}>
      {children}
    </div>
  );
}

/* ─── Section header ─── */
function SectionHeader({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="flex items-start gap-3 mb-1">
      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
        <span className="material-symbols-outlined text-primary text-xl">{icon}</span>
      </div>
      <div>
        <h2 className="text-lg font-bold text-on-surface">{title}</h2>
        <p className="text-sm text-on-surface-variant">{desc}</p>
      </div>
    </div>
  );
}

/* ─── Section nav items ─── */
const sections = [
  { id: 'profile', icon: 'person' },
  { id: 'omnivox', icon: 'school' },
  { id: 'study', icon: 'psychology' },
  { id: 'diagnostics', icon: 'accessibility_new' },
  { id: 'appearance', icon: 'palette' },
  { id: 'notifications', icon: 'notifications' },
  { id: 'security', icon: 'shield' },
] as const;

export default function SettingsPage() {
  const { lang, setLang, dict, t } = useLanguage();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostics | null>(null);
  const [saved, setSaved] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [activeSection, setActiveSection] = useState('profile');

  // Password change modal
  const [showPwModal, setShowPwModal] = useState(false);
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMsg, setPwMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Notification permission
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>('default');

  // Omnivox sync state
  const [matricule, setMatricule] = useState('');
  const [omPassword, setOmPassword] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState('');
  const [syncMsg, setSyncMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);

  useEffect(() => {
    setSettings(Store.getSettings());
    setDiagnostics(Store.getDiagnostics());
    setLastSync(localStorage.getItem(SYNC_TS_KEY));
    setNotifPermission(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
  }, []);

  /* scroll-spy */
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        for (const e of entries) {
          if (e.isIntersecting) setActiveSection(e.target.id);
        }
      },
      { rootMargin: '-20% 0px -60% 0px' },
    );
    for (const s of sections) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncOmnivox = async () => {
    if (!matricule || !omPassword) {
      setSyncMsg({ type: 'error', text: dict.settings.syncErrorEmpty });
      return;
    }
    setSyncing(true);
    setSyncMsg(null);
    setSyncStatusMsg('...');

    try {
      const startRes = await fetch('/api/omnivox/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matricule, password: omPassword }),
      });
      const startData = await startRes.json() as { sessionId?: string; error?: string };

      if (!startRes.ok || startData.error || !startData.sessionId) {
        setSyncMsg({ type: 'error', text: startData.error ?? dict.settings.syncErrorServer });
        setSyncing(false);
        return;
      }

      const sessionId = startData.sessionId;

      const poll = async (): Promise<void> => {
        const statusRes = await fetch(`/api/omnivox/status/${sessionId}`);
        const status = await statusRes.json() as {
          status: string; message: string;
          data?: { courses: Course[]; events: ScheduleEvent[]; deadlines: Deadline[]; documents: OmnivoxDocument[]; meta: { courseCount: number; eventCount: number; deadlineCount: number; documentCount: number } };
          error?: string;
        };

        setSyncStatusMsg(status.message ?? '');

        if (status.status === 'error') {
          setSyncMsg({ type: 'error', text: status.error ?? dict.settings.syncErrorServer });
          setSyncing(false);
          return;
        }

        if (status.status === 'complete' && status.data) {
          const { courses, events, deadlines, documents, meta } = status.data;
          if (courses.length) Store.set('courses', courses);
          if (events.length) Store.set('events', events);
          if (deadlines.length) Store.set('deadlines', deadlines);
          if (documents?.length) Store.set('documents', documents);
          const ts = new Date().toLocaleString(lang === 'fr' ? 'fr-CA' : 'en-CA');
          localStorage.setItem(SYNC_TS_KEY, ts);
          setLastSync(ts);
          setOmPassword('');
          // Auto-fill email with matricule@cstj.qc.ca
          const omnivoxEmail = `${matricule}@cstj.qc.ca`;
          update('userEmail', omnivoxEmail);
          Store.updateSettings({ userEmail: omnivoxEmail });
          setSyncMsg({
            type: 'success',
            text: t(dict.settings.syncSuccess, { courses: meta.courseCount, events: meta.eventCount, deadlines: meta.deadlineCount }),
          });
          setSyncing(false);
          return;
        }

        setTimeout(poll, 2000);
      };

      setTimeout(poll, 1500);
    } catch {
      setSyncMsg({ type: 'error', text: dict.settings.syncErrorConnect });
      setSyncing(false);
    }
  };

  if (!settings || !diagnostics) return null;

  const update = (key: keyof Settings, value: string | number | boolean) => {
    setSettings(prev => prev ? { ...prev, [key]: value } : prev);
  };

  const updateDiag = (key: keyof Diagnostics, value: boolean | string) => {
    setDiagnostics(prev => {
      if (!prev) return prev;
      const next = { ...prev, [key]: value };
      // Apply immediately to body + store
      Store.updateDiagnostics({ [key]: value });
      document.body.dataset.cbmode = next.colorBlindness === 'none' ? '' : next.colorBlindness;
      document.body.dataset.dyslexia = next.dyslexia ? 'true' : '';
      document.body.dataset.adhd = next.adhd ? 'true' : '';
      document.body.dataset.anxiety = next.anxiety ? 'true' : '';
      return next;
    });
  };

  const handleLanguageChange = (l: Lang) => {
    setLang(l);
    update('language', l);
    Store.updateSettings({ language: l });
  };

  const save = () => {
    if (settings) {
      // Merge with current store to keep changes made by ThemePicker etc.
      const current = Store.getSettings();
      Store.updateSettings({ ...current, ...settings, seasonTheme: current.seasonTheme, colorTheme: current.colorTheme });
      if (diagnostics) Store.updateDiagnostics(diagnostics);
      document.dispatchEvent(new CustomEvent('settings-changed'));
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  };

  const reset = () => {
    if (confirm(lang === 'fr' ? 'Réinitialiser toutes les données?' : 'Reset all data to defaults?')) {
      Store.reset();
      window.location.reload();
    }
  };

  const handleChangePassword = () => {
    const current = Store.getSettings().password;
    if (current && oldPw !== current) {
      setPwMsg({ type: 'error', text: lang === 'fr' ? 'Ancien mot de passe incorrect.' : 'Current password is incorrect.' });
      return;
    }
    if (!newPw || newPw.length < 4) {
      setPwMsg({ type: 'error', text: lang === 'fr' ? 'Le mot de passe doit contenir au moins 4 caractères.' : 'Password must be at least 4 characters.' });
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg({ type: 'error', text: lang === 'fr' ? 'Les mots de passe ne correspondent pas.' : 'Passwords do not match.' });
      return;
    }
    Store.updateSettings({ password: newPw });
    setPwMsg({ type: 'success', text: lang === 'fr' ? 'Mot de passe modifié!' : 'Password changed!' });
    setOldPw(''); setNewPw(''); setConfirmPw('');
    setTimeout(() => { setShowPwModal(false); setPwMsg(null); }, 1500);
  };

  const requestPushPermission = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      update('pushNotif', true);
      new Notification('EtudIrA', { body: lang === 'fr' ? 'Notifications activées!' : 'Notifications enabled!', icon: '/favicon.ico' });
    }
  };

  const applyDiagnostics = () => {
    if (!diagnostics) return;
    document.body.dataset.cbmode = diagnostics.colorBlindness === 'none' ? '' : diagnostics.colorBlindness;
    document.body.dataset.dyslexia = diagnostics.dyslexia ? 'true' : '';
  };

  const sectionLabels: Record<string, string> = {
    profile: dict.settings.profileInfo,
    omnivox: dict.settings.omnivoxTitle,
    study: dict.settings.studyPrefs,
    diagnostics: dict.profile.diagnosticsTitle,
    appearance: dict.settings.language,
    notifications: dict.settings.notifications,
    security: dict.settings.security,
  };

  const styles = ['visual', 'auditory', 'kinesthetic', 'reading'] as const;
  const styleConfig: Record<string, { icon: string; label: string; color: string; bg: string }> = {
    visual: { icon: 'visibility', label: dict.settings.styleVisual, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/30' },
    auditory: { icon: 'headphones', label: dict.settings.styleAuditory, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/30' },
    kinesthetic: { icon: 'gesture', label: dict.settings.styleKinesthetic, color: 'text-orange-600', bg: 'bg-orange-50 dark:bg-orange-900/30' },
    reading: { icon: 'menu_book', label: dict.settings.styleReading, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/30' },
  };

  const notifRows = [
    { key: 'emailNotif' as const, icon: 'mail', title: dict.settings.emailNotif, desc: dict.settings.emailNotifDesc },
    { key: 'pushNotif' as const, icon: 'notifications_active', title: dict.settings.pushNotif, desc: dict.settings.pushNotifDesc },
    { key: 'smsNotif' as const, icon: 'sms', title: dict.settings.smsNotif, desc: dict.settings.smsNotifDesc },
  ];

  const initials = settings.userName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();


  return (
    <div className="max-w-5xl mx-auto">
      {/* ═══ Profile Banner ═══ */}
      <div id="profile" className="relative mb-10 overflow-hidden rounded-3xl bg-linear-to-br from-primary via-primary-container to-secondary shadow-lg">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full -translate-y-1/2 translate-x-1/3" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white rounded-full translate-y-1/2 -translate-x-1/4" />
        </div>
        <div className="relative px-8 py-10 flex flex-col md:flex-row items-center gap-6">
          <div className="relative group cursor-pointer" onClick={() => setShowAvatarPicker(true)}>
            <div className="w-24 h-24 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white text-3xl font-bold shadow-lg ring-4 ring-white/20 overflow-hidden">
              {settings.avatar ? <span className="text-5xl">{settings.avatar}</span> : (initials || '?')}
            </div>
            <div className="absolute inset-0 rounded-2xl bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <span className="material-symbols-outlined text-white">photo_camera</span>
            </div>
          </div>
          <div className="text-center md:text-left flex-1">
            <h1 className="text-3xl font-extrabold text-white tracking-tight">{settings.userName || (lang === 'fr' ? 'Étudiant' : 'Student')}</h1>
            <p className="text-white/70 text-sm mt-1">{settings.userEmail || 'email@example.com'}</p>
            <div className="flex items-center gap-4 mt-3 justify-center md:justify-start">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/15 backdrop-blur-sm rounded-full text-white text-xs font-medium">
                <span className="material-symbols-outlined text-sm">school</span>
                {lang === 'fr' ? 'Étudiant' : 'Student'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/15 backdrop-blur-sm rounded-full text-white text-xs font-medium">
                <span className="material-symbols-outlined text-sm">target</span>
                {settings.studyGoal}h/{lang === 'fr' ? 'sem' : 'wk'}
              </span>
            </div>
          </div>
          <button
            onClick={() => {
              const el = document.getElementById('profile-form');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="px-5 py-2.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white rounded-xl font-semibold text-sm transition-all active:scale-95"
          >
            <span className="material-symbols-outlined text-sm mr-1 align-middle">edit</span>
            {lang === 'fr' ? 'Modifier' : 'Edit'}
          </button>
        </div>
      </div>

      <div className="flex gap-8">
        {/* ═══ Side Nav (desktop) ═══ */}
        <nav className="hidden lg:block w-56 shrink-0 sticky top-24 self-start">
          <div className="space-y-1">
            {sections.map(s => (
              <button
                key={s.id}
                onClick={() => {
                  document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  activeSection === s.id
                    ? 'bg-primary-container/40 text-primary'
                    : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-lg">{s.icon}</span>
                <span className="truncate">{sectionLabels[s.id]}</span>
              </button>
            ))}
          </div>
        </nav>

        {/* ═══ Main Content ═══ */}
        <div className="flex-1 min-w-0 space-y-8 pb-32">

          {/* ─── Profile Form ─── */}
          <section id="profile-form" className="scroll-mt-24">
            <SectionHeader icon="person" title={dict.settings.profileInfo} desc={dict.settings.profileDesc} />
            <Card className="p-6 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.settings.fullName}</label>
                  <input
                    value={settings.userName}
                    onChange={e => update('userName', e.target.value)}
                    className="w-full bg-surface-container-low border border-outline-variant/50 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl p-3 transition-all outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.settings.email}</label>
                  <input
                    value={settings.userEmail}
                    onChange={e => update('userEmail', e.target.value)}
                    className="w-full bg-surface-container-low border border-outline-variant/50 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl p-3 transition-all outline-none"
                    type="email"
                  />
                </div>
              </div>
            </Card>
          </section>

          {/* ─── AI Assistant ─── */}
          {/* ─── Omnivox ─── */}
          <section id="omnivox" className="scroll-mt-24">
            <SectionHeader icon="school" title={dict.settings.omnivoxTitle} desc={dict.settings.omnivoxDesc} />
            <Card className="p-6 mt-4 space-y-5">
              <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                <span className="material-symbols-outlined text-blue-600">domain</span>
                <p className="text-sm text-blue-800 dark:text-blue-300 font-medium">{dict.settings.omnivoxCollege}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.settings.matricule}</label>
                  <input value={matricule} onChange={e => setMatricule(e.target.value)} placeholder="1234567" maxLength={7} className="w-full bg-surface-container-low border border-outline-variant/50 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl p-3 transition-all outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.settings.password}</label>
                  <input value={omPassword} onChange={e => setOmPassword(e.target.value)} type="password" placeholder="••••••••" className="w-full bg-surface-container-low border border-outline-variant/50 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl p-3 transition-all outline-none" />
                </div>
              </div>
              <div className="flex items-center gap-4 flex-wrap">
                <button onClick={syncOmnivox} disabled={syncing} className="flex items-center gap-2 px-6 py-2.5 bg-primary text-on-primary font-semibold rounded-xl hover:opacity-90 transition-all active:scale-95 disabled:opacity-50 shadow-sm">
                  <span className={`material-symbols-outlined text-base ${syncing ? 'animate-spin' : ''}`}>{syncing ? 'progress_activity' : 'sync'}</span>
                  {syncing ? dict.settings.syncing : dict.settings.sync}
                </button>
                {syncing && syncStatusMsg && <span className="text-sm text-primary font-medium">{syncStatusMsg}</span>}
                {!syncing && lastSync && <span className="text-xs text-on-surface-variant">{t(dict.settings.lastSync, { ts: lastSync })}</span>}
              </div>
              {syncMsg && (
                <div className={`flex items-start gap-2 p-4 rounded-xl text-sm ${syncMsg.type === 'success' ? 'bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300' : 'bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300'}`}>
                  <span className="material-symbols-outlined text-base shrink-0 mt-0.5">{syncMsg.type === 'success' ? 'check_circle' : 'error'}</span>
                  {syncMsg.text}
                </div>
              )}
              <p className="text-xs text-on-surface-variant flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm">lock</span>
                {dict.settings.omnivoxPrivacy}
              </p>
            </Card>
          </section>

          {/* ─── Study Preferences ─── */}
          <section id="study" className="scroll-mt-24">
            <SectionHeader icon="psychology" title={dict.settings.studyPrefs} desc={dict.settings.studyPrefsDesc} />
            <Card className="p-6 mt-4 space-y-6">
              {/* Weekly Goal */}
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-on-surface">{dict.settings.weeklyGoal}</h3>
                  <p className="text-sm text-on-surface-variant">{dict.settings.weeklyGoalDesc}</p>
                </div>
                <div className="flex items-center gap-2 bg-surface-container-low px-4 py-2 rounded-xl">
                  <input
                    value={settings.studyGoal}
                    onChange={e => update('studyGoal', parseInt(e.target.value) || 0)}
                    className="w-14 bg-transparent border-none text-center font-bold text-primary text-lg outline-none"
                    type="number"
                  />
                  <span className="text-sm font-medium text-on-surface-variant">{dict.settings.hrs}</span>
                </div>
              </div>

              {/* Learning Style */}
              <div className="space-y-3 pt-2">
                <h3 className="font-semibold text-on-surface">{dict.settings.learningStyle}</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {styles.map(s => {
                    const cfg = styleConfig[s];
                    const active = settings.learningStyle === s;
                    return (
                      <button
                        key={s}
                        onClick={() => update('learningStyle', s)}
                        className={`relative flex flex-col items-center gap-2 p-4 rounded-2xl text-sm font-medium transition-all active:scale-95 border-2 ${
                          active
                            ? 'border-primary bg-primary-container/30 shadow-sm'
                            : 'border-transparent bg-surface-container-low hover:bg-surface-container-high'
                        }`}
                      >
                        {active && (
                          <div className="absolute top-2 right-2">
                            <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                          </div>
                        )}
                        <div className={`w-12 h-12 rounded-xl ${cfg.bg} flex items-center justify-center`}>
                          <span className={`material-symbols-outlined ${cfg.color} text-2xl`}>{cfg.icon}</span>
                        </div>
                        <span className="text-on-surface text-xs font-semibold">{cfg.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </Card>
          </section>

          {/* ─── Diagnostics ─── */}
          <section id="diagnostics" className="scroll-mt-24">
            <SectionHeader icon="accessibility_new" title={dict.profile.diagnosticsTitle} desc={dict.profile.diagnosticsDesc} />
            <Card className="p-6 mt-4 space-y-1">
              {([
                ['adhd', dict.profile.adhd, 'neurology'],
                ['dyslexia', dict.profile.dyslexia, 'text_fields'],
                ['anxiety', dict.profile.anxiety, 'spa'],
                ['procrastinator', dict.profile.procrastinator, 'timer'],
              ] as [keyof Diagnostics, string, string][]).map(([key, label, icon]) => (
                <div key={key} className="flex items-center justify-between py-3 px-2 rounded-xl hover:bg-surface-container-low transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-on-surface-variant text-xl">{icon}</span>
                    <span className="font-medium text-on-surface text-sm">{label}</span>
                  </div>
                  <input
                    type="checkbox"
                    className="toggle-checkbox"
                    checked={diagnostics[key] as boolean}
                    onChange={e => updateDiag(key, e.target.checked)}
                  />
                </div>
              ))}
              <div className="flex items-center justify-between py-3 px-2 rounded-xl hover:bg-surface-container-low transition-colors">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-on-surface-variant text-xl">contrast</span>
                  <span className="font-medium text-on-surface text-sm">{dict.profile.colorBlindness}</span>
                </div>
                <select
                  value={diagnostics.colorBlindness}
                  onChange={e => updateDiag('colorBlindness', e.target.value)}
                  className="bg-surface-container-low border border-outline-variant/50 rounded-xl px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  <option value="none">{dict.profile.cbNone}</option>
                  <option value="deuteranopia">{dict.profile.cbDeuteranopia}</option>
                  <option value="protanopia">{dict.profile.cbProtanopia}</option>
                  <option value="tritanopia">{dict.profile.cbTritanopia}</option>
                </select>
              </div>
            </Card>
          </section>

          {/* ─── Appearance (Language + Dark Mode) ─── */}
          <section id="appearance" className="scroll-mt-24">
            <SectionHeader icon="palette" title={lang === 'fr' ? 'Apparence' : 'Appearance'} desc={lang === 'fr' ? "Langue et thème de l'interface." : 'Language and interface theme.'} />
            <Card className="p-6 mt-4 space-y-6">
              {/* Language */}
              <div>
                <h3 className="font-semibold text-on-surface mb-3">{dict.settings.language}</h3>
                <div className="flex gap-3">
                  {(['en', 'fr'] as const).map(l => (
                    <button
                      key={l}
                      onClick={() => handleLanguageChange(l)}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all active:scale-95 border-2 ${
                        lang === l
                          ? 'border-primary bg-primary-container/30 text-primary'
                          : 'border-transparent bg-surface-container-low text-on-surface hover:bg-surface-container-high'
                      }`}
                    >
                      <span className="text-lg">{l === 'en' ? '🇬🇧' : '🇫🇷'}</span>
                      {l === 'en' ? 'English' : 'Français'}
                    </button>
                  ))}
                </div>
              </div>
              {/* Dark Mode */}
              <div className="flex items-center justify-between pt-4 border-t border-outline-variant/30">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-on-surface-variant">{settings.darkMode ? 'dark_mode' : 'light_mode'}</span>
                  <div>
                    <h3 className="font-semibold text-on-surface">{dict.settings.darkMode}</h3>
                    <p className="text-xs text-on-surface-variant">{dict.settings.darkModeDesc}</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  className="toggle-checkbox"
                  checked={settings.darkMode ?? false}
                  onChange={e => {
                    update('darkMode', e.target.checked);
                    Store.updateSettings({ darkMode: e.target.checked });
                    document.dispatchEvent(new CustomEvent('settings-changed'));
                  }}
                />
              </div>

              {/* Theme */}
              <div className="pt-4 border-t border-outline-variant/30">
                <h3 className="font-semibold text-on-surface mb-3">{lang === 'fr' ? 'Thème' : 'Theme'}</h3>
                <ThemePicker />
              </div>

              {/* Session End Date */}
              <div className="pt-4 border-t border-outline-variant/30">
                <h3 className="font-semibold text-on-surface mb-3">{lang === 'fr' ? 'Fin de session' : 'Session End'}</h3>
                <p className="text-xs text-on-surface-variant mb-3">{lang === 'fr' ? 'Date de fin de votre session pour le compteur.' : 'Your session end date for the countdown.'}</p>
                <div className="flex items-center gap-4">
                  <span className="material-symbols-outlined text-primary">event</span>
                  <input
                    type="date"
                    value={settings.sessionEndDate ?? ''}
                    onChange={e => update('sessionEndDate' as keyof Settings, e.target.value)}
                    className="bg-surface-container-low border border-outline-variant/50 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl p-3 outline-none"
                  />
                </div>
              </div>
            </Card>
          </section>

          {/* ─── Notifications ─── */}
          <section id="notifications" className="scroll-mt-24">
            <SectionHeader icon="notifications" title={dict.settings.notifications} desc={dict.settings.notifDesc} />
            <Card className="p-6 mt-4 space-y-1">
              {notifRows.map(({ key, icon, title, desc }) => (
                <div key={key} className="flex items-center justify-between py-3 px-2 rounded-xl hover:bg-surface-container-low transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary text-lg">{icon}</span>
                    </div>
                    <div>
                      <p className="font-medium text-on-surface text-sm">{title}</p>
                      <p className="text-xs text-on-surface-variant">{desc}</p>
                    </div>
                  </div>
                  <input
                    checked={settings[key]}
                    onChange={e => {
                      if (key === 'pushNotif' && e.target.checked && notifPermission !== 'granted') {
                        requestPushPermission();
                      } else {
                        update(key, e.target.checked);
                        Store.updateSettings({ [key]: e.target.checked });
                      }
                    }}
                    className="toggle-checkbox"
                    type="checkbox"
                  />
                </div>
              ))}
              {notifPermission === 'denied' && (
                <p className="text-xs text-error px-2 py-1">{lang === 'fr' ? 'Les notifications sont bloquées dans votre navigateur. Activez-les dans les paramètres du navigateur.' : 'Notifications are blocked in your browser. Enable them in browser settings.'}</p>
              )}
            </Card>
          </section>

          {/* ─── Security ─── */}
          <section id="security" className="scroll-mt-24">
            <SectionHeader icon="shield" title={dict.settings.security} desc={dict.settings.securityDesc} />
            <Card className="p-6 mt-4 space-y-4">
              <div className="flex items-center justify-between p-4 bg-surface-container-low rounded-xl">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-on-surface-variant">passkey</span>
                  <div>
                    <h3 className="font-semibold text-on-surface text-sm">{dict.settings.twoFactor}</h3>
                    <p className="text-xs text-on-surface-variant">{dict.settings.twoFactorDesc}</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  className="toggle-checkbox"
                  checked={settings.twoFactor}
                  onChange={e => {
                    update('twoFactor', e.target.checked);
                    Store.updateSettings({ twoFactor: e.target.checked });
                  }}
                />
              </div>
              <button onClick={() => { setShowPwModal(true); setPwMsg(null); setOldPw(''); setNewPw(''); setConfirmPw(''); }} className="flex items-center justify-between p-4 bg-surface-container-low rounded-xl w-full hover:bg-surface-container-high transition-colors">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-on-surface-variant">lock</span>
                  <span className="font-semibold text-on-surface text-sm">{dict.common.changePassword}</span>
                </div>
                <span className="material-symbols-outlined text-on-surface-variant text-lg">chevron_right</span>
              </button>
              <div className="pt-4 border-t border-outline-variant/30 flex gap-3 flex-wrap">
                <button onClick={() => { Store.loadDemoData(); window.location.reload(); }} className="flex items-center gap-2 px-5 py-2.5 bg-primary/10 text-primary font-semibold rounded-xl text-sm hover:bg-primary/20 transition-colors active:scale-95">
                  <span className="material-symbols-outlined text-base">science</span>
                  {lang === 'fr' ? 'Charger les données démo' : 'Load demo data'}
                </button>
                <button onClick={reset} className="flex items-center gap-2 px-5 py-2.5 bg-error/10 text-error font-semibold rounded-xl text-sm hover:bg-error/20 transition-colors active:scale-95">
                  <span className="material-symbols-outlined text-base">restart_alt</span>
                  {dict.common.resetAllData}
                </button>
              </div>
              <div className="pt-4 border-t border-outline-variant/30">
                <button
                  onClick={() => { Store.reset(); window.location.reload(); }}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-error text-white font-semibold rounded-xl text-sm hover:bg-error/90 transition-colors active:scale-95"
                >
                  <span className="material-symbols-outlined text-base">logout</span>
                  {lang === 'fr' ? 'Se déconnecter' : 'Log out'}
                </button>
              </div>
            </Card>
          </section>
        </div>
      </div>

      {/* ═══ Save FAB ═══ */}
      <div className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 md:-translate-x-[calc(50%+160px)] z-40">
        <button
          onClick={save}
          className={`flex items-center gap-2 px-8 py-4 rounded-2xl shadow-2xl font-bold tracking-tight transition-all active:scale-95 ${
            saved
              ? 'bg-green-600 text-white scale-105'
              : 'bg-primary text-on-primary hover:scale-105 hover:shadow-3xl'
          }`}
        >
          <span className="material-symbols-outlined">{saved ? 'check' : 'save'}</span>
          {saved ? (dict.common.settingsSaved) : dict.common.saveChanges}
        </button>
      </div>

      <AvatarPicker
        open={showAvatarPicker}
        onClose={() => setShowAvatarPicker(false)}
        onSelect={emoji => update('avatar', emoji)}
      />

      {/* ═══ Change Password Modal ═══ */}
      <Modal open={showPwModal} onClose={() => setShowPwModal(false)} title={lang === 'fr' ? 'Changer le mot de passe' : 'Change Password'}>
        <div className="space-y-4">
          {Store.getSettings().password && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{lang === 'fr' ? 'Mot de passe actuel' : 'Current password'}</label>
              <input value={oldPw} onChange={e => setOldPw(e.target.value)} type="password" className="w-full bg-surface-container-low border border-outline-variant/50 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl p-3 outline-none" />
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{lang === 'fr' ? 'Nouveau mot de passe' : 'New password'}</label>
            <input value={newPw} onChange={e => setNewPw(e.target.value)} type="password" className="w-full bg-surface-container-low border border-outline-variant/50 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl p-3 outline-none" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{lang === 'fr' ? 'Confirmer' : 'Confirm'}</label>
            <input value={confirmPw} onChange={e => setConfirmPw(e.target.value)} type="password" className="w-full bg-surface-container-low border border-outline-variant/50 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl p-3 outline-none" />
          </div>
          {pwMsg && (
            <div className={`flex items-center gap-2 p-3 rounded-xl text-sm ${pwMsg.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
              <span className="material-symbols-outlined text-base">{pwMsg.type === 'success' ? 'check_circle' : 'error'}</span>
              {pwMsg.text}
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <button onClick={() => setShowPwModal(false)} className="flex-1 py-3 bg-surface-container-high text-on-surface rounded-xl font-semibold">{dict.common.cancel}</button>
            <button onClick={handleChangePassword} className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-semibold active:scale-95">{dict.common.save}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
