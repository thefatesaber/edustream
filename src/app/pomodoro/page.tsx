'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Store } from '@/lib/store';
import type { Course } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';
import { useFelicitations } from '@/contexts/FelicitationsContext';

type Phase = 'work' | 'shortBreak' | 'longBreak';
const DURATIONS: Record<Phase, number> = { work: 25 * 60, shortBreak: 5 * 60, longBreak: 15 * 60 };

export default function PomodoroPage() {
  const { dict, t } = useLanguage();
  const { showFelicitations } = useFelicitations();
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('work');
  const [timeLeft, setTimeLeft] = useState(DURATIONS.work);
  const [running, setRunning] = useState(false);
  const [workCount, setWorkCount] = useState(0);
  const [todaySessions, setTodaySessions] = useState(0);
  const [todayMinutes, setTodayMinutes] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setCourses(Store.getCourses());
    const today = new Date().toISOString().slice(0, 10);
    const sessions = Store.getPomodoroSessions().filter(s => s.type === 'work' && s.completed && new Date(s.startedAt).toISOString().slice(0, 10) === today);
    setTodaySessions(sessions.length);
    setTodayMinutes(sessions.reduce((sum, s) => sum + s.duration, 0));
  }, []);

  const completePhase = useCallback(() => {
    setRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);

    if (phase === 'work') {
      const dur = DURATIONS.work / 60;
      Store.addPomodoroSession({ courseId: selectedCourse, startedAt: Date.now() - dur * 60000, duration: dur, type: 'work', completed: true });
      Store.addStudySession({ date: new Date().toISOString().slice(0, 10), courseId: selectedCourse, minutes: dur, type: 'pomodoro' });
      Store.updateDailyGoal(dur);
      Store.addXP(Store.XP.POMODORO);
      Store.updateChallengeProgress(dur);
      showFelicitations(Store.XP.POMODORO, t(dict.pomodoro.sessionComplete, { xp: Store.XP.POMODORO }));
      setTodaySessions(prev => prev + 1);
      setTodayMinutes(prev => prev + dur);
      const newCount = workCount + 1;
      setWorkCount(newCount);
      const nextPhase = newCount % 4 === 0 ? 'longBreak' : 'shortBreak';
      setPhase(nextPhase);
      setTimeLeft(DURATIONS[nextPhase]);
    } else {
      setPhase('work');
      setTimeLeft(DURATIONS.work);
    }
  }, [phase, selectedCourse, workCount, showFelicitations, dict, t]);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { completePhase(); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running, completePhase]);

  const toggle = () => setRunning(r => !r);
  const resetTimer = () => { setRunning(false); setTimeLeft(DURATIONS[phase]); };
  const skip = () => completePhase();

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const total = DURATIONS[phase];
  const progress = ((total - timeLeft) / total) * 100;
  const circumference = 2 * Math.PI * 120;
  const dashOffset = circumference - (progress / 100) * circumference;

  const phaseColors: Record<Phase, string> = { work: 'text-primary', shortBreak: 'text-green-500', longBreak: 'text-secondary' };
  const phaseLabels: Record<Phase, string> = { work: dict.pomodoro.work, shortBreak: dict.pomodoro.shortBreak, longBreak: dict.pomodoro.longBreak };
  const strokeColors: Record<Phase, string> = { work: 'var(--color-primary)', shortBreak: '#22c55e', longBreak: 'var(--color-secondary)' };

  return (
    <div className="max-w-lg mx-auto text-center">
      <h1 className="text-3xl font-extrabold text-on-surface tracking-tight mb-2">{dict.pomodoro.title}</h1>

      {/* Phase indicator */}
      <div className="flex gap-2 justify-center mb-8">
        {(['work', 'shortBreak', 'longBreak'] as Phase[]).map(p => (
          <button key={p} onClick={() => { if (!running) { setPhase(p); setTimeLeft(DURATIONS[p]); } }} className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${phase === p ? `${phaseColors[p]} bg-primary-container/30` : 'text-on-surface-variant bg-surface-container-low'}`}>
            {phaseLabels[p]}
          </button>
        ))}
      </div>

      {/* Timer circle */}
      <div className="relative w-48 h-48 sm:w-64 sm:h-64 mx-auto mb-8">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 260 260">
          <circle cx="130" cy="130" r="120" fill="none" stroke="var(--color-surface-container-high)" strokeWidth="8" />
          <circle cx="130" cy="130" r="120" fill="none" stroke={strokeColors[phase]} strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={dashOffset} className="transition-all duration-1000" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-5xl font-extrabold ${phaseColors[phase]} tabular-nums`}>
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </span>
          <span className="text-sm text-on-surface-variant mt-1">{phaseLabels[phase]}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-3 justify-center mb-8">
        <button onClick={resetTimer} className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center hover:bg-surface-container-highest transition-colors">
          <span className="material-symbols-outlined text-on-surface-variant">restart_alt</span>
        </button>
        <button onClick={toggle} className={`px-10 py-3 rounded-2xl font-bold text-lg transition-all active:scale-95 ${running ? 'bg-surface-container-high text-on-surface' : 'bg-primary text-on-primary shadow-lg'}`}>
          <span className="material-symbols-outlined text-xl mr-2 align-middle">{running ? 'pause' : 'play_arrow'}</span>
          {running ? dict.pomodoro.pause : dict.pomodoro.start}
        </button>
        <button onClick={skip} className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center hover:bg-surface-container-highest transition-colors">
          <span className="material-symbols-outlined text-on-surface-variant">skip_next</span>
        </button>
      </div>

      {/* Course selector */}
      <div className="mb-8">
        <select value={selectedCourse ?? ''} onChange={e => setSelectedCourse(e.target.value || null)} className="bg-surface-container-low border border-outline-variant/50 rounded-xl px-4 py-3 text-sm font-medium outline-none focus:border-primary w-full max-w-xs">
          <option value="">{dict.pomodoro.noCourse}</option>
          {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {/* Stats */}
      <div className="flex gap-4 justify-center">
        <div className="bg-surface-container-lowest rounded-2xl px-6 py-4 shadow-sm border border-outline-variant/30">
          <p className="text-2xl font-bold text-primary">{todaySessions}</p>
          <p className="text-xs text-on-surface-variant">{t(dict.pomodoro.sessionsToday, { count: todaySessions })}</p>
        </div>
        <div className="bg-surface-container-lowest rounded-2xl px-6 py-4 shadow-sm border border-outline-variant/30">
          <p className="text-2xl font-bold text-primary">{todayMinutes}</p>
          <p className="text-xs text-on-surface-variant">{t(dict.pomodoro.totalFocus, { minutes: todayMinutes })}</p>
        </div>
        <div className="bg-surface-container-lowest rounded-2xl px-6 py-4 shadow-sm border border-outline-variant/30">
          <p className="text-2xl font-bold text-secondary">{workCount}</p>
          <p className="text-xs text-on-surface-variant">Pomodoros</p>
        </div>
      </div>
    </div>
  );
}
