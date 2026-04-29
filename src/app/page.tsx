'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Store } from '@/lib/store';
import type { Course, Deadline, UserProgress, DailyGoal, Companion, DailyChallenge } from '@/lib/store';
import Modal from '@/components/Modal';
import XPBar from '@/components/XPBar';
import CompanionWidget from '@/components/CompanionWidget';
import SmartSuggestionCard from '@/components/SmartSuggestionCard';
import StudyRecommendationCard from '@/components/StudyRecommendationCard';
import SessionCountdown from '@/components/SessionCountdown';
import { useLanguage } from '@/contexts/LanguageContext';
import { useFelicitations } from '@/contexts/FelicitationsContext';

export default function Dashboard() {
  const router = useRouter();
  const { dict, t, lang } = useLanguage();
  const { showFelicitations } = useFelicitations();
  const [courses, setCourses] = useState<Course[]>([]);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [userName, setUserName] = useState('Alex');
  const [showAddDeadline, setShowAddDeadline] = useState(false);
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);
  const [dailyGoal, setDailyGoal] = useState<DailyGoal | null>(null);
  const [companion, setCompanion] = useState<Companion | null>(null);
  const [challenge, setChallenge] = useState<DailyChallenge | null>(null);
  const [deadlinesExpanded, setDeadlinesExpanded] = useState(false);

  const generateChallenge = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10);
    const existing = Store.getDailyChallenge();
    if (existing && existing.date === today) { setChallenge(existing); return; }
    const allCourses = Store.getCourses();
    if (allCourses.length === 0) return;
    const templates = [
      { type: 'study' as const, desc: 'Study for 30 minutes', descFr: 'Étudie pendant 30 minutes', target: 30 },
      { type: 'flashcard' as const, desc: 'Review 10 flashcards', descFr: 'Révise 10 fiches', target: 10 },
      { type: 'quiz' as const, desc: 'Complete a quiz', descFr: 'Complète un quiz', target: 1 },
      { type: 'review' as const, desc: 'Complete a module', descFr: 'Complète un module', target: 1 },
    ];
    const tmpl = templates[Math.floor(Math.random() * templates.length)];
    const course = allCourses[Math.floor(Math.random() * allCourses.length)];
    const c: DailyChallenge = {
      date: today, type: tmpl.type, targetCourseId: course.id,
      description: `${tmpl.desc} (${course.name})`, descriptionFr: `${tmpl.descFr} (${course.name})`,
      targetValue: tmpl.target, currentValue: 0, completed: false, xpAwarded: false,
    };
    Store.setDailyChallenge(c);
    setChallenge(c);
  }, []);

  const load = useCallback(() => {
    const loadedCourses = Store.getCourses();
    setCourses(loadedCourses);
    // Build code → clean name lookup from courses (strip first 13 chars: "XXX-XCX-XX - ")
    const codeToClean = new Map<string, string>();
    for (const c of loadedCourses) {
      const code = c.name.slice(0, 10); // e.g. "420-2C4-JR"
      codeToClean.set(code, c.name.slice(13));
    }
    // Patch deadlines: resolve course name from code, or assign if only one course
    const dls = Store.getDeadlines().map(d => {
      // Already has a clean course name
      if (d.course && d.course !== 'Cours' && d.course.length > 3) {
        // If it's a full code+name string, strip the code
        if (d.course.length > 13 && d.course[3] === '-') return { ...d, course: d.course.slice(13) };
        return d;
      }
      // Single course fallback
      if (codeToClean.size === 1) return { ...d, course: [...codeToClean.values()][0] };
      return d;
    });
    setDeadlines(dls);
    setUserName(Store.getSettings().userName.split(' ')[0]);
    setUserProgress(Store.getUserProgress());
    setDailyGoal(Store.getDailyGoal());
    setCompanion(Store.getCompanion());
  }, []);

  const diagnostics = Store.getDiagnostics();
  const isAnxiety = diagnostics.anxiety;
  const isProcrastinator = diagnostics.procrastinator;

  useEffect(() => {
    load();
    generateChallenge();
    const { streakUpdated, xpGained } = Store.updateStreak();
    if (streakUpdated && xpGained > 0) {
      showFelicitations(xpGained, dict.gamification.streakContinued);
      const up = Store.getUserProgress();
      const newBadges = Store.checkAndUnlockBadges(up.streak);
      for (const b of newBadges) {
        showFelicitations(Store.XP.BADGE, `🏅 ${lang === 'fr' ? b.nameFr : b.name}!`);
      }
      Store.updatePersonalRecords();
    }

    // Procrastinator: push notifications for deadlines within 7 days
    if (isProcrastinator && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      const upcoming = Store.getDeadlines().filter(d => {
        if (d.done) return false;
        const days = Math.ceil((new Date(d.dueDate).getTime() - Date.now()) / 86400000);
        return days >= 0 && days <= 7;
      });
      const notifKey = 'edustream_procrastinator_notif_' + new Date().toISOString().slice(0, 10);
      if (upcoming.length > 0 && !localStorage.getItem(notifKey)) {
        localStorage.setItem(notifKey, 'true');
        const body = lang === 'fr'
          ? `Tu as ${upcoming.length} échéance${upcoming.length > 1 ? 's' : ''} cette semaine. C'est le moment de s'y mettre!`
          : `You have ${upcoming.length} deadline${upcoming.length > 1 ? 's' : ''} this week. Time to get started!`;
        new Notification('EtudIrA', { body, icon: '/favicon.ico' });
      }
    }
  }, [load, showFelicitations, dict.gamification.streakContinued, isProcrastinator, lang]);

  const toggleDeadline = (id: string) => {
    const { xpGained } = Store.toggleDeadlineDone(id);
    if (xpGained > 0) showFelicitations(xpGained, dict.gamification.assignmentOnTime);
    load();
  };
  const deleteDeadline = (id: string) => { Store.deleteDeadline(id); load(); };

  const handleAddDeadline = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    Store.addDeadline({ title: fd.get('title') as string, dueDate: fd.get('dueDate') as string, course: fd.get('course') as string, done: false });
    setShowAddDeadline(false);
    load();
  };

  const gradients: Record<string, string> = { MATHEMATICS: 'from-blue-100 to-indigo-200', SCIENCES: 'from-green-100 to-emerald-200', HUMANITIES: 'from-amber-100 to-orange-200', ECONOMICS: 'from-emerald-100 to-green-200' };
  const icons: Record<string, string> = { MATHEMATICS: 'functions', SCIENCES: 'biotech', HUMANITIES: 'menu_book', ECONOMICS: 'trending_up' };
  const iconColors: Record<string, string> = { MATHEMATICS: 'text-blue-600', SCIENCES: 'text-green-600', HUMANITIES: 'text-amber-700', ECONOMICS: 'text-emerald-600' };

  const avgProgress = courses.length > 0
    ? Math.round(courses.reduce((sum, c) => sum + c.progress, 0) / courses.length)
    : 0;
  const goalMinutes = Store.getSettings().studyGoal * 60;

  return (
    <>
      <section className="mb-6 max-w-4xl">
        <h1 className="text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight mb-2">{t(dict.dashboard.welcomeBack, { userName })}</h1>
        <p className="text-lg text-on-surface-variant font-medium">{dict.dashboard.subtitle}</p>
      </section>

      <div className="flex flex-wrap items-start gap-4 mb-2">
        {userProgress && dailyGoal && (
          <XPBar
            xp={userProgress.xp}
            streak={userProgress.streak}
            dailyMinutes={dailyGoal.minutesStudied}
            goalMinutes={goalMinutes}
          />
        )}
        <SessionCountdown />
      </div>

      {/* Daily Challenge */}
      {challenge && !challenge.completed && (
        <div className="mb-6 max-w-6xl bg-secondary-container/20 border border-secondary/20 rounded-xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-on-secondary-container text-2xl">emoji_events</span>
          </div>
          <div className="flex-1">
            <p className="font-bold text-on-surface text-sm">{dict.challenge.title}</p>
            <p className="text-sm text-on-surface-variant mt-0.5">{lang === 'fr' ? challenge.descriptionFr : challenge.description}</p>
            <div className="mt-2 flex items-center gap-3">
              <div className="flex-1 h-2 bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-secondary rounded-full transition-all" style={{ width: `${(challenge.currentValue / challenge.targetValue) * 100}%` }} />
              </div>
              <span className="text-xs font-bold text-secondary">{t(dict.challenge.progress, { current: challenge.currentValue, target: challenge.targetValue })}</span>
            </div>
          </div>
          <span className="text-xs font-bold text-secondary bg-secondary-container px-2 py-1 rounded-full">{t(dict.challenge.bonusXP, { xp: Store.XP.DAILY_CHALLENGE })}</span>
        </div>
      )}
      {challenge?.completed && (
        <div className="mb-6 max-w-6xl bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
          <span className="material-symbols-outlined text-green-600 text-xl">check_circle</span>
          <p className="text-sm font-semibold text-green-800">{t(dict.challenge.completed, { xp: Store.XP.DAILY_CHALLENGE })}</p>
        </div>
      )}

      <div className="grid grid-cols-12 gap-6 md:gap-8 max-w-6xl">
        <SmartSuggestionCard />
        <StudyRecommendationCard />

        {/* Progress Cards */}
        <div className="col-span-12 lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {courses.length === 0 ? (
            <div className="col-span-2 bg-surface-container-lowest p-8 rounded-xl shadow-[0px_20px_40px_rgba(25,28,29,0.05)] border-l-4 border-outline-variant text-center">
              <span className="material-symbols-outlined text-5xl text-outline mb-3">school</span>
              <p className="text-on-surface-variant text-sm mb-4">{dict.dashboard.noCourses}</p>
              <button onClick={() => router.push('/courses')} className="px-5 py-2 bg-primary text-white rounded-md font-semibold text-sm hover:opacity-90 active:scale-95">
                {dict.dashboard.addACourse}
              </button>
            </div>
          ) : [...courses].sort((a, b) => {
            const now = Date.now();
            const activeDeadlines = deadlines.filter(d => !d.done);
            const getClosest = (course: Course) => {
              const match = activeDeadlines.find(d => d.course.includes(course.name) || course.name.includes(d.course));
              return match ? new Date(match.dueDate).getTime() - now : Infinity;
            };
            return getClosest(a) - getClosest(b);
          }).slice(0, 2).map((c, i) => (
            <div key={c.id} className={`col-span-2 md:col-span-1 bg-surface-container-lowest p-6 rounded-xl shadow-[0px_20px_40px_rgba(25,28,29,0.05)] border-l-4 ${i === 0 ? 'border-primary' : 'border-secondary'} hover:-translate-y-0.5 transition-transform cursor-pointer`} onClick={() => router.push(`/courses/${c.id}`)}>
              <div className="flex justify-between items-start mb-4">
                <span className={`text-sm font-bold ${i === 0 ? 'text-primary' : 'text-secondary'} tracking-wider uppercase`}>{c.category}</span>
                <span className="text-2xl font-bold text-on-surface">{c.progress}%</span>
              </div>
              <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                <div className={`${i === 0 ? 'bg-primary' : 'bg-secondary'} h-full rounded-full transition-all duration-1000`} style={{ width: `${c.progress}%` }} />
              </div>
              <p className="mt-4 text-xs text-on-surface-variant">{t(dict.dashboard.modulesRemaining, { count: c.totalModules - c.completedModules })}</p>
            </div>
          ))}
        </div>

        {/* Deadlines */}
        <div className="col-span-12 lg:col-span-5 bg-surface-container-lowest p-6 rounded-xl shadow-[0px_20px_40px_rgba(25,28,29,0.05)]">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-on-surface">{dict.dashboard.upcomingDeadlines}</h3>
            <button onClick={() => setShowAddDeadline(true)} className="p-1 hover:bg-slate-100 rounded-md transition-colors">
              <span className="material-symbols-outlined text-primary text-xl">add_circle</span>
            </button>
          </div>
          <div className="space-y-3">
            {deadlines.length === 0 && (
              <p className="text-sm text-on-surface-variant text-center py-4">{dict.dashboard.noDeadlines}</p>
            )}
            {(() => {
              const sorted = [...deadlines].sort((a, b) => {
                if (a.done !== b.done) return a.done ? 1 : -1;
                return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
              });
              return deadlinesExpanded ? sorted : sorted.slice(0, 4);
            })().map(d => {
              const days = Math.ceil((new Date(d.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
              const red = days <= 5;
              const yellow = days <= 10 && days > 5;
              const month = new Date(d.dueDate).toLocaleString(lang, { month: 'short' });
              const day = new Date(d.dueDate).getDate();
              const raw = d.course || '';
              const displayCourse = (raw.length > 13 && raw[3] === '-') ? raw.slice(13) : raw;
              return (
                <div key={d.id} className={`flex items-center gap-4 p-3 ${red ? 'bg-error-container/10' : yellow ? 'bg-amber-50 dark:bg-amber-900/10' : 'bg-surface-container-low'} rounded-lg hover:opacity-80 transition-all cursor-pointer group`}>
                  <div className={`w-10 h-10 rounded ${red ? 'bg-error-container text-on-error-container' : yellow ? 'bg-amber-100 text-amber-800 dark:bg-amber-800/30 dark:text-amber-200' : 'bg-primary-fixed-dim text-on-primary-fixed-variant'} flex flex-col items-center justify-center`}>
                    <span className="text-[10px] font-bold uppercase">{month}</span>
                    <span className="text-sm font-bold">{day}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-bold text-on-surface ${d.done ? 'line-through opacity-50' : ''}`}>{d.title}</p>
                    {displayCourse && <p className="text-xs text-on-surface-variant truncate">{displayCourse}</p>}
                    <p className={`text-xs ${red && !isAnxiety ? 'text-error' : yellow && !isAnxiety ? 'text-amber-600 dark:text-amber-400' : 'text-on-surface-variant'} font-medium`}>
                      {d.done
                        ? dict.dashboard.doneLabel
                        : days <= 0
                          ? (isAnxiety ? (lang === 'fr' ? 'À remettre bientôt' : 'Due soon') : dict.dashboard.overdue)
                          : isAnxiety
                            ? (lang === 'fr' ? `Encore ${days} jour${days > 1 ? 's' : ''}, tu es capable!` : `${days} day${days > 1 ? 's' : ''} left, you got this!`)
                            : days === 1 ? t(dict.dashboard.dueIn, { days }) : t(dict.dashboard.dueInPlural, { days })}
                    </p>
                  </div>
                  <button onClick={e => { e.stopPropagation(); toggleDeadline(d.id); }} className="md:opacity-0 md:group-hover:opacity-100 transition-opacity p-1">
                    <span className={`material-symbols-outlined text-sm ${d.done ? 'text-primary' : 'text-outline'}`}>{d.done ? 'check_circle' : 'radio_button_unchecked'}</span>
                  </button>
                  <button onClick={e => { e.stopPropagation(); deleteDeadline(d.id); }} className="md:opacity-0 md:group-hover:opacity-100 transition-opacity p-1">
                    <span className="material-symbols-outlined text-sm text-error">close</span>
                  </button>
                </div>
              );
            })}
            {deadlines.length > 4 && (
              <button onClick={() => setDeadlinesExpanded(!deadlinesExpanded)} className="w-full flex items-center justify-center gap-1 pt-2 text-sm text-on-surface-variant hover:text-primary transition-colors">
                <span className={`material-symbols-outlined text-lg transition-transform ${deadlinesExpanded ? 'rotate-180' : ''}`}>expand_more</span>
                {deadlinesExpanded ? dict.dashboard.showLess : `${deadlines.length - 4} +`}
              </button>
            )}
          </div>
        </div>

        {/* Companion Widget */}
        {companion && (
          <div className="col-span-12 lg:col-span-4">
            <CompanionWidget
              companion={companion}
              avgProgress={avgProgress}
              dailyGoalMet={dailyGoal?.goalMetAt !== null}
            />
          </div>
        )}

        {/* Recent Activity */}
        {courses.length > 0 && (
          <div className={`col-span-12 ${companion ? 'lg:col-span-8' : 'col-span-12'}`}>
            <h3 className="text-xl font-bold text-on-surface mb-6">{dict.dashboard.recentActivity}</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {courses.slice(0, 3).map(c => (
                <div key={c.id} className="group overflow-hidden bg-surface-container-lowest rounded-xl shadow-[0px_20px_40px_rgba(25,28,29,0.05)] flex flex-col cursor-pointer hover:shadow-md transition-all" onClick={() => router.push(`/courses/${c.id}`)}>
                  <div className={`h-32 bg-gradient-to-br ${gradients[c.category] || 'from-slate-100 to-slate-200'} flex items-center justify-center`}>
                    <span className={`material-symbols-outlined ${iconColors[c.category] || 'text-slate-600'} text-6xl group-hover:scale-110 transition-transform duration-500`}>{icons[c.category] || 'school'}</span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <span className={`px-2 py-1 ${c.badgeColor} rounded-full text-[10px] font-bold uppercase tracking-wider`}>{c.category}</span>
                      <h4 className="mt-2 font-bold text-on-surface">{c.name}</h4>
                      <p className="text-xs text-on-surface-variant mt-1">{c.progress}% complete</p>
                    </div>
                    <div className="flex justify-between items-center mt-4">
                      <span className="text-xs font-semibold text-primary flex items-center gap-1">
                        {c.progress >= 100 ? dict.common.review : dict.common.resume} <span className="material-symbols-outlined text-sm">{c.progress >= 100 ? 'history' : 'arrow_forward'}</span>
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <Modal open={showAddDeadline} onClose={() => setShowAddDeadline(false)} title={dict.common.addDeadline}>
        <form onSubmit={handleAddDeadline}>
          <div className="space-y-4">
            <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.courses.name}</label><input name="title" required className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded p-3 mt-1" placeholder="Final Exam" /></div>
            <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.schedule.titleField}</label><input name="dueDate" type="date" required className="w-full bg-surface-container-low border-none rounded p-3 mt-1" /></div>
            <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.courses.category}</label><input name="course" className="w-full bg-surface-container-low border-none rounded p-3 mt-1" placeholder="Mathematics" /></div>
          </div>
          <div className="flex gap-3 mt-8">
            <button type="button" onClick={() => setShowAddDeadline(false)} className="flex-1 py-3 bg-surface-container-high text-on-surface rounded-md font-semibold">{dict.common.cancel}</button>
            <button type="submit" className="flex-1 py-3 bg-primary text-white rounded-md font-semibold active:scale-95">{dict.common.add}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
