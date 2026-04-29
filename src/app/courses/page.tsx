'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Store } from '@/lib/store';
import type { Course } from '@/lib/store';
import Modal from '@/components/Modal';
import { useLanguage } from '@/contexts/LanguageContext';
import { useFelicitations } from '@/contexts/FelicitationsContext';

function CourseIcon({ course, size = 'text-6xl' }: { course: Course; size?: string }) {
  const isComplete = course.progress >= 100;
  const dictCount = Store.getDictationsByCourse(course.id).length;
  return (
    <div className="relative inline-block">
      <span
        className={`material-symbols-outlined ${isComplete ? 'text-amber-500' : course.iconColor} ${size}`}
        style={isComplete ? { fontVariationSettings: "'FILL' 1" } : undefined}
      >
        {isComplete ? 'menu_book' : course.icon}
      </span>
      {dictCount > 0 && (
        <span className="absolute -top-1 -right-1 w-5 h-5 bg-tertiary text-on-tertiary rounded-full text-[10px] font-bold flex items-center justify-center">
          {dictCount}
        </span>
      )}
    </div>
  );
}

export default function CoursesPage() {
  const router = useRouter();
  const { dict, t } = useLanguage();
  const { showFelicitations } = useFelicitations();
  const [courses, setCourses] = useState<Course[]>([]);
  const [showAdd, setShowAdd] = useState(false);

  const load = useCallback(() => { setCourses(Store.getCourses()); }, []);
  useEffect(() => { load(); }, [load]);

  const increment = (id: string) => {
    const c = courses.find(x => x.id === id);
    if (!c || c.progress >= 100) return;
    const { xpGained } = Store.updateCourseProgress(id, c.progress + Math.round(100 / c.totalModules));
    if (xpGained > 0) showFelicitations(xpGained, dict.gamification.moduleComplete);
    const updated = Store.getCourses().find(x => x.id === id);
    if (updated && updated.progress >= 100) {
      Store.addAchievement({ type: 'module_complete', courseId: id, courseName: c.name, earnedAt: Date.now(), medalIcon: c.icon });
    }
    load();
  };

  const remove = (id: string) => { if (confirm(dict.courses.deleteConfirm)) { Store.deleteCourse(id); load(); } };

  const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const category = fd.get('category') as string;
    const iconMap: Record<string, string> = { MATHEMATICS: 'calculate', SCIENCES: 'biotech', HUMANITIES: 'auto_stories', ECONOMICS: 'trending_up', COMPUTER_SCIENCE: 'code', LANGUAGES: 'translate' };
    const colorMap: Record<string, string> = { MATHEMATICS: 'from-blue-100 to-indigo-200', SCIENCES: 'from-teal-100 to-cyan-200', HUMANITIES: 'from-amber-100 to-orange-200', ECONOMICS: 'from-emerald-100 to-green-200', COMPUTER_SCIENCE: 'from-violet-100 to-purple-200', LANGUAGES: 'from-pink-100 to-rose-200' };
    const icMap: Record<string, string> = { MATHEMATICS: 'text-indigo-600', SCIENCES: 'text-teal-600', HUMANITIES: 'text-amber-700', ECONOMICS: 'text-emerald-600', COMPUTER_SCIENCE: 'text-violet-600', LANGUAGES: 'text-pink-600' };
    Store.addCourse({
      name: fd.get('name') as string, category, description: fd.get('description') as string,
      totalModules: parseInt(fd.get('modules') as string) || 10, nextTopic: (fd.get('nextTopic') as string) || 'Getting Started',
      icon: iconMap[category] || 'school', color: colorMap[category] || 'from-slate-100 to-slate-200',
      iconColor: icMap[category] || 'text-slate-600', badgeColor: 'bg-secondary-container text-on-secondary-container',
    });
    setShowAdd(false); load();
  };


  const categories = [
    { value: 'MATHEMATICS', label: dict.courses.catMath },
    { value: 'SCIENCES', label: dict.courses.catSciences },
    { value: 'HUMANITIES', label: dict.courses.catHumanities },
    { value: 'ECONOMICS', label: dict.courses.catEconomics },
    { value: 'COMPUTER_SCIENCE', label: dict.courses.catCS },
    { value: 'LANGUAGES', label: dict.courses.catLanguages },
  ];

  return (
    <>
      <header className="mb-12 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-on-surface mb-2">{dict.courses.title}</h1>
          <p className="text-on-surface-variant font-medium">{dict.courses.subtitle}</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-md font-semibold text-sm hover:opacity-90 active:scale-95">
          <span className="material-symbols-outlined text-sm">add</span> {dict.common.addCourse}
        </button>
      </header>

      {courses.length === 0 ? (
        <div className="text-center py-20">
          <span className="material-symbols-outlined text-6xl text-outline mb-4">school</span>
          <p className="text-on-surface-variant">{dict.courses.noCourses}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((c) => (
            <div key={c.id} onClick={() => router.push(`/courses/${c.id}`)} className="bg-surface-container-lowest rounded-lg p-6 shadow-sm group hover:-translate-y-0.5 transition-transform relative cursor-pointer">
              <button onClick={e => { e.stopPropagation(); remove(c.id); }} className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity p-1 bg-surface-container-low rounded-full shadow z-10">
                <span className="material-symbols-outlined text-error text-sm">delete</span>
              </button>
              <div className={`mb-5 aspect-[4/3] rounded overflow-hidden bg-linear-to-br ${c.color} flex items-center justify-center`}>
                <CourseIcon course={c} size="text-6xl" />
              </div>
              <span className={`px-3 py-1 ${c.badgeColor} rounded-full text-xs font-bold tracking-wide mb-3 inline-block`}>{c.category}</span>
              <h3 className="text-lg font-bold text-on-surface mb-1">{c.name}</h3>
              <p className="text-on-surface-variant text-xs line-clamp-2 mb-4">{c.description}</p>
              <div className="mb-4">
                <div className="flex justify-between text-xs font-semibold mb-2 text-on-surface-variant">
                  <span>{c.progress}%</span>
                  <span>{t(dict.courses.leftLabel, { count: c.totalModules - c.completedModules })}</span>
                </div>
                <div className="w-full h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                  <div className="h-full bg-linear-to-r from-primary to-primary-container rounded-full transition-all" style={{ width: `${c.progress}%` }} />
                </div>
              </div>
              <button onClick={e => { e.stopPropagation(); increment(c.id); }} className="w-full bg-linear-to-r from-primary to-primary-container text-on-primary px-4 py-2 rounded-md font-semibold text-sm active:scale-95 mb-2">
                {c.progress >= 100 ? dict.common.completed : dict.common.completeModule}
              </button>
              <button onClick={e => { e.stopPropagation(); router.push(`/dictation?courseId=${c.id}`); }} className="w-full text-sm text-secondary font-medium flex items-center justify-center gap-1 py-2 rounded-md bg-secondary-container hover:opacity-90 active:scale-95">
                <span className="material-symbols-outlined text-sm">record_voice_over</span>
                {dict.dictation.title}
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title={dict.common.addCourse}>
        <form onSubmit={handleAdd}>
          <div className="space-y-4">
            <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.courses.name}</label><input name="name" required className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded p-3 mt-1" placeholder="Organic Chemistry" /></div>
            <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.courses.category}</label>
              <select name="category" className="w-full bg-surface-container-low border-none rounded p-3 mt-1">
                {categories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select></div>
            <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.courses.description}</label><textarea name="description" className="w-full bg-surface-container-low border-none rounded p-3 mt-1 resize-none h-20" placeholder="Brief description..." /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.courses.modules}</label><input name="modules" type="number" defaultValue={10} min={1} className="w-full bg-surface-container-low border-none rounded p-3 mt-1" /></div>
              <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.courses.firstTopic}</label><input name="nextTopic" className="w-full bg-surface-container-low border-none rounded p-3 mt-1" placeholder="Introduction" /></div>
            </div>
          </div>
          <div className="flex gap-3 mt-8">
            <button type="button" onClick={() => setShowAdd(false)} className="flex-1 py-3 bg-surface-container-high text-on-surface rounded-md font-semibold">{dict.common.cancel}</button>
            <button type="submit" className="flex-1 py-3 bg-primary text-white rounded-md font-semibold active:scale-95">{dict.common.addCourse}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
