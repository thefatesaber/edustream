'use client';

import { useState, useEffect } from 'react';
import { Store } from '@/lib/store';
import type { StudySession, Course } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';

export default function StatsPage() {
  const { dict, t, lang } = useLanguage();
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loginDates, setLoginDates] = useState<string[]>([]);

  useEffect(() => {
    setSessions(Store.getStudySessions());
    setCourses(Store.getCourses());
    setLoginDates(Store.getUserProgress().loginDates);
  }, []);

  // Last 14 days bar chart data
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 86400000);
    const dateStr = d.toISOString().slice(0, 10);
    const mins = sessions.filter(s => s.date === dateStr).reduce((sum, s) => sum + s.minutes, 0);
    return { date: dateStr, day: d.toLocaleDateString(lang, { weekday: 'short' }).slice(0, 2), mins };
  });
  const maxMins = Math.max(1, ...last14.map(d => d.mins));

  // Top courses by total minutes
  const courseMinutes = new Map<string, number>();
  for (const s of sessions) {
    if (s.courseId) courseMinutes.set(s.courseId, (courseMinutes.get(s.courseId) ?? 0) + s.minutes);
  }
  const topCourses = [...courseMinutes.entries()]
    .map(([id, mins]) => ({ course: courses.find(c => c.id === id), mins }))
    .filter(x => x.course)
    .sort((a, b) => b.mins - a.mins)
    .slice(0, 5);
  const topMax = Math.max(1, ...topCourses.map(x => x.mins));

  // Streak calendar — last 90 days
  const today = new Date();
  const calendarDays = Array.from({ length: 91 }, (_, i) => {
    const d = new Date(today.getTime() - (90 - i) * 86400000);
    const dateStr = d.toISOString().slice(0, 10);
    const mins = sessions.filter(s => s.date === dateStr).reduce((sum, s) => sum + s.minutes, 0);
    const loggedIn = loginDates.includes(dateStr);
    return { dateStr, mins, loggedIn };
  });

  // Summary stats
  const totalSessions = Store.getPomodoroSessions().filter(s => s.completed && s.type === 'work').length;
  const totalMinutes = sessions.reduce((sum, s) => sum + s.minutes, 0);
  const avgSession = totalSessions > 0 ? Math.round(totalMinutes / totalSessions) : 0;
  const thisWeekMins = last14.slice(7).reduce((sum, d) => sum + d.mins, 0);

  if (sessions.length === 0 && totalSessions === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <span className="material-symbols-outlined text-6xl text-outline mb-4">bar_chart</span>
        <h1 className="text-3xl font-extrabold text-on-surface mb-2">{dict.stats.title}</h1>
        <p className="text-on-surface-variant">{dict.stats.noData}</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-extrabold text-on-surface tracking-tight mb-1">{dict.stats.title}</h1>
      <p className="text-on-surface-variant mb-8">{dict.stats.subtitle}</p>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { icon: 'timer', label: dict.stats.totalSessions, val: totalSessions },
          { icon: 'schedule', label: dict.stats.avgSession, val: `${avgSession} ${dict.stats.minutes}` },
          { icon: 'today', label: dict.stats.thisWeek, val: `${thisWeekMins} ${dict.stats.minutes}` },
          { icon: 'trending_up', label: dict.stats.studyTime, val: totalMinutes >= 60 ? `${Math.round(totalMinutes / 60)}${dict.stats.hours}` : `${totalMinutes} ${dict.stats.minutes}` },
        ].map(s => (
          <div key={s.label} className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm border border-outline-variant/30 text-center">
            <span className="material-symbols-outlined text-primary text-2xl">{s.icon}</span>
            <p className="text-2xl font-bold text-on-surface mt-1">{s.val}</p>
            <p className="text-xs text-on-surface-variant">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Bar chart — last 14 days */}
      <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/30 mb-8">
        <h2 className="font-bold text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">bar_chart</span>
          {dict.stats.studyTime} — {lang === 'fr' ? '14 derniers jours' : 'Last 14 days'}
        </h2>
        <div className="flex items-end gap-1.5 h-40">
          {last14.map(d => (
            <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
              <span className="text-[10px] text-on-surface-variant font-medium">{d.mins > 0 ? d.mins : ''}</span>
              <div className="w-full rounded-t-md bg-primary/80 transition-all" style={{ height: `${(d.mins / maxMins) * 100}%`, minHeight: d.mins > 0 ? '4px' : '0px' }} />
              <span className="text-[10px] text-on-surface-variant">{d.day}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Streak calendar */}
        <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/30">
          <h2 className="font-bold text-on-surface mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">calendar_month</span>
            {dict.stats.streakCalendar}
          </h2>
          <div className="grid grid-cols-7 sm:grid-cols-13 gap-1">
            {calendarDays.map(d => {
              const intensity = d.mins >= 60 ? 'bg-primary' : d.mins >= 30 ? 'bg-primary/70' : d.mins > 0 ? 'bg-primary/40' : d.loggedIn ? 'bg-primary/20' : 'bg-surface-container-high';
              return (
                <div key={d.dateStr} className={`w-3 h-3 rounded-sm ${intensity}`} title={`${d.dateStr}: ${d.mins} min`} />
              );
            })}
          </div>
          <div className="flex items-center gap-2 mt-3 text-[10px] text-on-surface-variant">
            <span>{lang === 'fr' ? 'Moins' : 'Less'}</span>
            <div className="w-3 h-3 rounded-sm bg-surface-container-high" />
            <div className="w-3 h-3 rounded-sm bg-primary/20" />
            <div className="w-3 h-3 rounded-sm bg-primary/40" />
            <div className="w-3 h-3 rounded-sm bg-primary/70" />
            <div className="w-3 h-3 rounded-sm bg-primary" />
            <span>{lang === 'fr' ? 'Plus' : 'More'}</span>
          </div>
        </div>

        {/* Top courses */}
        <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/30">
          <h2 className="font-bold text-on-surface mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">school</span>
            {dict.stats.topCourses}
          </h2>
          {topCourses.length === 0 ? (
            <p className="text-sm text-on-surface-variant">{dict.stats.noData}</p>
          ) : (
            <div className="space-y-3">
              {topCourses.map(({ course, mins }) => (
                <div key={course!.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-on-surface truncate">{course!.name}</span>
                    <span className="text-on-surface-variant shrink-0 ml-2">{mins} {dict.stats.minutes}</span>
                  </div>
                  <div className="h-2 bg-surface-container-high rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(mins / topMax) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
