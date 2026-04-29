'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Store } from '@/lib/store';
import type { ScheduleEvent, Deadline } from '@/lib/store';
import Modal from '@/components/Modal';
import { useLanguage } from '@/contexts/LanguageContext';
import { downloadICS } from '@/lib/ics';

const colorMap: Record<string, { bg: string; border: string; text: string }> = {
  primary:   { bg: 'bg-primary/10',             border: 'border-primary',             text: 'text-primary' },
  secondary: { bg: 'bg-secondary-container/20', border: 'border-secondary-container', text: 'text-on-secondary-container' },
  tertiary:  { bg: 'bg-tertiary-container/10',  border: 'border-tertiary-container',  text: 'text-tertiary-container' },
  error:     { bg: 'bg-error-container/20',     border: 'border-error',               text: 'text-error' },
  '#6366f1': { bg: 'bg-indigo-50',  border: 'border-indigo-400',  text: 'text-indigo-700' },
  '#0ea5e9': { bg: 'bg-sky-50',     border: 'border-sky-400',     text: 'text-sky-700' },
  '#10b981': { bg: 'bg-emerald-50', border: 'border-emerald-400', text: 'text-emerald-700' },
  '#f59e0b': { bg: 'bg-amber-50',   border: 'border-amber-400',   text: 'text-amber-700' },
  '#ec4899': { bg: 'bg-pink-50',    border: 'border-pink-400',    text: 'text-pink-700' },
  '#8b5cf6': { bg: 'bg-violet-50',  border: 'border-violet-400',  text: 'text-violet-700' },
};

// 0h–24h (25 labels, 24 slots)
const HOURS = Array.from({ length: 25 }, (_, i) => i);
const PX_PER_HOUR = 60;

type ViewMode = 'event' | '1day' | '5days' | '7days' | 'month';

/* ─── helpers ─── */

function getMonday(d: Date): Date {
  const copy = new Date(d);
  const dow = copy.getDay();
  copy.setDate(copy.getDate() + (dow === 0 ? -6 : 1 - dow));
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function getSunday(d: Date): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() - copy.getDay());
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function dayOfWeek(d: Date): number {
  const dow = d.getDay();
  return dow === 0 ? 7 : dow; // 1=Mon…7=Sun
}

function formatTime(h: number): string {
  const hrs = Math.floor(h);
  const mins = Math.round((h % 1) * 60);
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}

/* ─── component ─── */

export default function SchedulePage() {
  const { dict, lang } = useLanguage();
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [view, setView] = useState<ViewMode>('7days');
  const [refDate, setRefDate] = useState(() => new Date());
  const scrollRef = useRef<HTMLDivElement>(null);

  const locale = lang === 'fr' ? 'fr-CA' : 'en-CA';
  const dayLabelsMon = dict.schedule.days; // index 0=Mon…6=Sun
  // Reorder for Sun-first display: D-L-M-M-J-V-S
  const dayLabels = [dayLabelsMon[6], ...dayLabelsMon.slice(0, 6)];

  const load = useCallback(() => {
    setEvents(Store.getEvents());
    setDeadlines(Store.getDeadlines());
  }, []);
  useEffect(() => { load(); }, [load]);

  // Auto-scroll to 8h on mount
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 8 * PX_PER_HOUR;
  }, [view]);

  const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }, []);

  /* navigation */
  const navigate = (dir: -1 | 1) => {
    setRefDate(prev => {
      const next = new Date(prev);
      if (view === 'month') next.setMonth(next.getMonth() + dir);
      else if (view === '1day') next.setDate(next.getDate() + dir);
      else next.setDate(next.getDate() + dir * 7);
      return next;
    });
  };
  const goToday = () => setRefDate(new Date());

  /* visible days for grid views */
  const visibleDays = useMemo((): Date[] => {
    if (view === 'month' || view === 'event') return [];
    if (view === '1day') {
      const d = new Date(refDate); d.setHours(0, 0, 0, 0);
      return [d];
    }
    if (view === '5days') {
      const mon = getMonday(refDate);
      return Array.from({ length: 5 }, (_, i) => {
        const d = new Date(mon);
        d.setDate(mon.getDate() + i);
        return d;
      });
    }
    // 7days: start from Sunday (D-L-M-M-J-V-S)
    const sun = getSunday(refDate);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(sun);
      d.setDate(sun.getDate() + i);
      return d;
    });
  }, [refDate, view]);

  /* header label */
  const headerLabel = useMemo(() => {
    if (view === 'month') {
      return refDate.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
    }
    if (view === 'event') return dict.schedule.viewEvent;
    if (view === '1day') {
      return refDate.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' });
    }
    const first = visibleDays[0];
    const last = visibleDays[visibleDays.length - 1];
    if (!first || !last) return '';
    return `${first.toLocaleDateString(locale, { month: 'short', day: 'numeric' })} – ${last.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }, [refDate, view, visibleDays, locale, dict]);

  /* grid class */
  const gridClass = view === '1day' ? 'calendar-grid-1' : view === '5days' ? 'calendar-grid-5' : 'calendar-grid';

  /* events & deadlines for a given date column */
  const eventsForDay = (date: Date) => events.filter(e => e.day === dayOfWeek(date));
  const deadlinesForDay = (date: Date) => deadlines.filter(dl => {
    const d = new Date(dl.dueDate + 'T00:00:00');
    return isSameDay(d, date);
  });

  /* remove event */
  const remove = (id: string) => { Store.deleteEvent(id); load(); };

  /* add event */
  const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    Store.addEvent({
      title: fd.get('title') as string,
      day: parseInt(fd.get('day') as string),
      startHour: parseFloat(fd.get('startHour') as string),
      duration: parseFloat(fd.get('duration') as string),
      color: fd.get('color') as string,
    });
    setShowAdd(false);
    load();
  };

  /* ─── month helpers ─── */
  const monthGrid = useMemo(() => {
    if (view !== 'month') return [];
    const year = refDate.getFullYear();
    const month = refDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDow = firstDay.getDay(); // 0=Sun
    const cells: (Date | null)[] = [];
    // pad leading empty cells (Sunday-based)
    for (let i = 0; i < startDow; i++) cells.push(null);
    for (let d = 1; d <= lastDay.getDate(); d++) cells.push(new Date(year, month, d));
    // pad trailing to fill last row
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [refDate, view]);

  /* ─── view mode buttons ─── */
  const views: { key: ViewMode; label: string; icon: string }[] = [
    { key: 'event', label: dict.schedule.viewEvent, icon: 'view_agenda' },
    { key: '1day', label: dict.schedule.view1Day, icon: 'calendar_today' },
    { key: '5days', label: dict.schedule.view5Days, icon: 'date_range' },
    { key: '7days', label: dict.schedule.view7Days, icon: 'calendar_view_week' },
    { key: 'month', label: dict.schedule.viewMonth, icon: 'calendar_month' },
  ];

  return (
    <>
      {/* ═══ Header ═══ */}
      <header className="mb-6 space-y-4">
        <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tighter text-on-surface mb-1">{dict.schedule.title}</h1>
            <p className="text-on-surface-variant font-medium capitalize">{headerLabel}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => downloadICS(Store.getDeadlines())} className="px-4 py-2 bg-surface-container-high text-on-surface text-sm font-semibold rounded-md hover:opacity-90 active:scale-95 flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">download</span> ICS
            </button>
            <button onClick={() => setShowAdd(true)} className="px-4 py-2 bg-primary text-white text-sm font-semibold rounded-md hover:opacity-90 active:scale-95 flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">add</span> {dict.schedule.addEvent}
            </button>
          </div>
        </div>

        {/* Navigation + View switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* View mode tabs */}
          <div className="flex bg-surface-container-low rounded-lg p-1 gap-0.5 overflow-x-auto">
            {views.map(v => (
              <button
                key={v.key}
                onClick={() => setView(v.key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1 whitespace-nowrap transition-all ${
                  view === v.key
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-sm">{v.icon}</span>
                <span className="hidden sm:inline">{v.label}</span>
              </button>
            ))}
          </div>

          {/* Date navigation */}
          <div className="flex items-center gap-2">
            <button onClick={() => navigate(-1)} className="p-1.5 rounded-md hover:bg-surface-container-high active:scale-95 transition-all">
              <span className="material-symbols-outlined text-on-surface-variant">chevron_left</span>
            </button>
            <button onClick={goToday} className="px-3 py-1.5 text-xs font-semibold rounded-md bg-surface-container-high text-on-surface hover:bg-surface-container-highest active:scale-95 transition-all">
              {dict.schedule.today}
            </button>
            <button onClick={() => navigate(1)} className="p-1.5 rounded-md hover:bg-surface-container-high active:scale-95 transition-all">
              <span className="material-symbols-outlined text-on-surface-variant">chevron_right</span>
            </button>
          </div>
        </div>
      </header>

      {/* ═══ Event List View ═══ */}
      {view === 'event' && (
        <div className="space-y-4">
          {[7, 1, 2, 3, 4, 5, 6].map(dow => {
            const dayEvts = events.filter(e => e.day === dow);
            if (dayEvts.length === 0) return null;
            // dayLabelsMon: index 0=Mon…6=Sun
            return (
              <div key={dow} className="bg-surface-container-lowest rounded-xl p-4 shadow-sm">
                <h3 className="text-sm font-bold text-on-surface-variant uppercase tracking-wider mb-3">{dayLabelsMon[dow - 1]}</h3>
                <div className="space-y-2">
                  {dayEvts.sort((a, b) => a.startHour - b.startHour).map(evt => {
                    const colors = colorMap[evt.color] ?? colorMap.primary;
                    return (
                      <div key={evt.id} className={`flex items-center gap-3 p-3 rounded-lg ${colors.bg} border-l-4 ${colors.border} group`}>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-bold ${colors.text} truncate`}>{evt.title}</p>
                          <p className={`text-xs ${colors.text} opacity-70`}>{formatTime(evt.startHour)} – {formatTime(evt.startHour + evt.duration)}</p>
                        </div>
                        <button onClick={() => remove(evt.id)} className="opacity-0 group-hover:opacity-100 transition-opacity p-1">
                          <span className={`material-symbols-outlined text-sm ${colors.text}`}>close</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Upcoming deadlines */}
          {deadlines.filter(dl => !dl.done).length > 0 && (
            <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm">
              <h3 className="text-sm font-bold text-on-surface-variant uppercase tracking-wider mb-3">
                <span className="material-symbols-outlined text-sm align-middle mr-1">flag</span>
                {dict.schedule.deadline}s
              </h3>
              <div className="space-y-2">
                {deadlines.filter(dl => !dl.done).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).map(dl => (
                  <div key={dl.id} className="flex items-center gap-3 p-3 rounded-lg bg-error-container/20 border-l-4 border-error">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-error truncate">{dl.title}</p>
                      <p className="text-xs text-error opacity-70">{dl.course} · {new Date(dl.dueDate + 'T00:00:00').toLocaleDateString(locale, { month: 'short', day: 'numeric' })}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {events.length === 0 && deadlines.filter(dl => !dl.done).length === 0 && (
            <div className="mt-16 flex flex-col items-center gap-3 text-on-surface-variant">
              <span className="material-symbols-outlined text-5xl opacity-30">calendar_month</span>
              <p className="font-medium">{dict.schedule.noEvents}</p>
            </div>
          )}
        </div>
      )}

      {/* ═══ Grid View (1day / 5days / 7days) ═══ */}
      {(view === '1day' || view === '5days' || view === '7days') && (
        <div className="bg-surface-container-lowest rounded-xl shadow-[0px_20px_40px_rgba(25,28,29,0.05)] overflow-hidden">
          {/* Day headers */}
          <div className={`${gridClass} bg-surface-container-low border-b border-outline-variant/10`}>
            <div className="h-12" />
            {visibleDays.map((date, i) => {
              const isToday_ = isSameDay(date, today);
              const dow = dayOfWeek(date);
              return (
                <div key={i} className={`h-12 flex flex-col items-center justify-center border-l border-outline-variant/10 ${isToday_ ? 'bg-primary-container/5' : ''}`}>
                  <span className={`text-[10px] uppercase tracking-widest font-bold ${isToday_ ? 'text-primary' : 'text-on-surface-variant'}`}>
                    {dayLabelsMon[dow - 1]}
                  </span>
                  <span className={`text-lg font-bold ${isToday_ ? 'text-primary' : ''}`}>{date.getDate()}</span>
                </div>
              );
            })}
          </div>

          {/* Time grid — scrollable, starts at 8h */}
          <div ref={scrollRef} className="relative overflow-auto" style={{ maxHeight: '70vh' }}>
            <div className={`${gridClass} relative min-w-[280px] sm:min-w-[320px]`}>
              {/* Hour labels */}
              <div className="flex flex-col">
                {HOURS.map(h => (
                  <div key={h} className="flex items-start justify-end pr-4 pt-2 text-[11px] text-on-surface-variant font-medium" style={{ height: PX_PER_HOUR }}>
                    {h}h
                  </div>
                ))}
              </div>

              {/* Day columns */}
              {visibleDays.map((date, colIdx) => {
                const isToday_ = isSameDay(date, today);
                const dayEvts = eventsForDay(date);
                const dayDls = deadlinesForDay(date);
                return (
                  <div key={colIdx} className={`border-l border-outline-variant/5 relative ${isToday_ ? 'bg-primary-container/5' : ''}`} style={{ minHeight: HOURS.length * PX_PER_HOUR }}>
                    {/* Schedule events */}
                    {dayEvts.map(evt => {
                      const colors = colorMap[evt.color] ?? colorMap.primary;
                      const top = evt.startHour * PX_PER_HOUR;
                      const height = evt.duration * PX_PER_HOUR;
                      return (
                        <div key={evt.id} className={`absolute left-1 right-1 ${colors.bg} border-l-4 ${colors.border} rounded-r p-2 z-10 hover:opacity-80 cursor-pointer transition-all group/evt overflow-hidden`} style={{ top, height }}>
                          <p className={`text-[11px] font-bold ${colors.text} leading-tight truncate`}>{evt.title}</p>
                          <p className={`text-[10px] ${colors.text} opacity-70`}>{formatTime(evt.startHour)} – {formatTime(evt.startHour + evt.duration)}</p>
                          <button onClick={() => remove(evt.id)} className="absolute top-1 right-1 opacity-0 group-hover/evt:opacity-100 transition-opacity">
                            <span className={`material-symbols-outlined text-xs ${colors.text}`}>close</span>
                          </button>
                        </div>
                      );
                    })}
                    {/* Deadline markers at top */}
                    {dayDls.map((dl, i) => (
                      <div key={dl.id} className="absolute left-1 right-1 bg-error-container/30 border-l-4 border-error rounded-r px-2 py-1 z-20" style={{ top: i * 24 }}>
                        <p className="text-[10px] font-bold text-error truncate"><span className="material-symbols-outlined text-[10px] align-middle mr-0.5">flag</span>{dl.title}</p>
                      </div>
                    ))}
                  </div>
                );
              })}

              {/* Grid lines */}
              <div className="absolute inset-0 pointer-events-none" style={{ left: 80 }}>
                {HOURS.map(h => <div key={h} className="border-b border-outline-variant/5" style={{ height: PX_PER_HOUR }} />)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ Month View ═══ */}
      {view === 'month' && (
        <div className="bg-surface-container-lowest rounded-xl shadow-[0px_20px_40px_rgba(25,28,29,0.05)] overflow-hidden">
          {/* Day-of-week headers */}
          <div className="grid grid-cols-7 bg-surface-container-low border-b border-outline-variant/10">
            {dayLabels.map(d => (
              <div key={d} className="h-10 flex items-center justify-center">
                <span className="text-[10px] uppercase tracking-widest font-bold text-on-surface-variant">{d}</span>
              </div>
            ))}
          </div>

          {/* Calendar cells */}
          <div className="grid grid-cols-7">
            {monthGrid.map((date, i) => {
              if (!date) {
                return <div key={`empty-${i}`} className="min-h-24 border-b border-r border-outline-variant/5 bg-surface-container-low/30" />;
              }
              const isToday_ = isSameDay(date, today);
              const dow = dayOfWeek(date);
              const cellEvents = events.filter(e => e.day === dow);
              const cellDeadlines = deadlinesForDay(date);
              const isCurrentMonth = date.getMonth() === refDate.getMonth();

              return (
                <div key={i} className={`min-h-24 border-b border-r border-outline-variant/5 p-1.5 ${isToday_ ? 'bg-primary-container/5' : ''} ${!isCurrentMonth ? 'opacity-40' : ''}`}>
                  <span className={`text-xs font-bold block mb-1 ${isToday_ ? 'text-primary bg-primary/10 w-6 h-6 rounded-full flex items-center justify-center' : 'text-on-surface-variant'}`}>
                    {date.getDate()}
                  </span>
                  <div className="space-y-0.5">
                    {cellEvents.slice(0, 3).map(evt => {
                      const colors = colorMap[evt.color] ?? colorMap.primary;
                      return (
                        <div key={evt.id} className={`${colors.bg} ${colors.border} border-l-2 rounded-r px-1 py-0.5 truncate`}>
                          <span className={`text-[9px] font-semibold ${colors.text} leading-none`}>{evt.title}</span>
                        </div>
                      );
                    })}
                    {cellDeadlines.slice(0, 2).map(dl => (
                      <div key={dl.id} className="bg-error-container/20 border-l-2 border-error rounded-r px-1 py-0.5 truncate">
                        <span className="text-[9px] font-semibold text-error leading-none">{dl.title}</span>
                      </div>
                    ))}
                    {(cellEvents.length + cellDeadlines.length) > 3 && (
                      <span className="text-[9px] text-on-surface-variant">+{cellEvents.length + cellDeadlines.length - 3}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ Empty state (grid views) ═══ */}
      {(view === '1day' || view === '5days' || view === '7days') && events.length === 0 && (
        <div className="mt-16 flex flex-col items-center gap-3 text-on-surface-variant">
          <span className="material-symbols-outlined text-5xl opacity-30">calendar_month</span>
          <p className="font-medium">{dict.schedule.noEvents}</p>
        </div>
      )}

      {/* ═══ Add Event Modal ═══ */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title={dict.schedule.addEvent}>
        <form onSubmit={handleAdd}>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.schedule.titleField}</label>
              <input name="title" required className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded p-3 mt-1" placeholder={dict.schedule.eventPlaceholder} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.schedule.day}</label>
                <select name="day" className="w-full bg-surface-container-low border-none rounded p-3 mt-1">
                  {dayLabelsMon.map((d, i) => <option key={d} value={i + 1}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.schedule.color}</label>
                <select name="color" className="w-full bg-surface-container-low border-none rounded p-3 mt-1">
                  <option value="primary">{dict.schedule.colorBlue}</option>
                  <option value="secondary">{dict.schedule.colorPurple}</option>
                  <option value="tertiary">{dict.schedule.colorOrange}</option>
                  <option value="error">{dict.schedule.colorRed}</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.schedule.start}</label>
                <select name="startHour" className="w-full bg-surface-container-low border-none rounded p-3 mt-1">
                  {HOURS.slice(0, 24).map(h => <option key={h} value={h}>{h}h</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.schedule.duration}</label>
                <select name="duration" className="w-full bg-surface-container-low border-none rounded p-3 mt-1">
                  <option value="0.5">{dict.schedule.dur30}</option>
                  <option value="1">{dict.schedule.dur1h}</option>
                  <option value="1.5">{dict.schedule.dur1h30}</option>
                  <option value="2">{dict.schedule.dur2h}</option>
                  <option value="3">{dict.schedule.dur3h}</option>
                </select>
              </div>
            </div>
          </div>
          <div className="flex gap-3 mt-8">
            <button type="button" onClick={() => setShowAdd(false)} className="flex-1 py-3 bg-surface-container-high text-on-surface rounded-md font-semibold">{dict.common.cancel}</button>
            <button type="submit" className="flex-1 py-3 bg-primary text-white rounded-md font-semibold active:scale-95">{dict.common.add}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
