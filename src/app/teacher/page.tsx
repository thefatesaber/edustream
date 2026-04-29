'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Store } from '@/lib/store';
import { generateCode } from '@/lib/gameCode';
import { useLanguage } from '@/contexts/LanguageContext';

const CLASS_CODE_KEY = 'teacher_class_code';

export default function TeacherPage() {
  const router = useRouter();
  const { dict } = useLanguage();

  const [teacherMode, setTeacherMode] = useState<boolean | null>(null);
  const [courseContent, setCourseContent] = useState('');
  const [deckName, setDeckName] = useState('');
  const [classCode, setClassCode] = useState('');
  const [imported, setImported] = useState(false);
  const [deckCreated, setDeckCreated] = useState(false);

  useEffect(() => {
    const settings = Store.getSettings();
    if (!settings.teacherMode) {
      router.push('/');
      return;
    }
    setTeacherMode(true);
    const saved = localStorage.getItem(CLASS_CODE_KEY);
    if (saved) setClassCode(saved);
  }, [router]);

  const handleImportCourse = () => {
    if (!courseContent.trim()) return;
    // Extract course name from first line
    const lines = courseContent.trim().split('\n');
    const name = lines[0].replace(/^#+\s*/, '').trim() || 'Imported Course';
    Store.addCourse({
      name,
      category: 'HUMANITIES',
      description: lines.slice(1, 3).join(' ').trim() || courseContent.substring(0, 120),
      totalModules: 10,
      nextTopic: 'Introduction',
      icon: 'school',
      color: 'from-slate-100 to-slate-200',
      iconColor: 'text-slate-600',
      badgeColor: 'bg-secondary-container text-on-secondary-container',
    });
    setCourseContent('');
    setImported(true);
    setTimeout(() => setImported(false), 3000);
  };

  const handleCreateDeck = () => {
    if (!deckName.trim()) return;
    Store.addDeck({ name: deckName, courseId: '', cards: [] });
    setDeckName('');
    setDeckCreated(true);
    setTimeout(() => setDeckCreated(false), 3000);
  };

  const handleGenerateClassCode = () => {
    const code = generateCode();
    localStorage.setItem(CLASS_CODE_KEY, code);
    setClassCode(code);
  };

  if (teacherMode === null) return null;

  return (
    <>
      <header className="mb-10">
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-4xl font-extrabold tracking-tight text-on-surface">{dict.teacher.title}</h1>
          <span className="px-3 py-1 bg-tertiary text-on-tertiary text-xs font-bold rounded-full">TEACHER</span>
        </div>
        <p className="text-on-surface-variant">{dict.teacher.teacherModeDesc}</p>
      </header>

      <div className="space-y-8 max-w-2xl">
        {/* Import Course Plan */}
        <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm">
          <h2 className="text-xl font-bold text-on-surface mb-1">{dict.teacher.uploadTitle}</h2>
          <p className="text-sm text-on-surface-variant mb-4">{dict.teacher.uploadDesc}</p>
          <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2 block">
            {dict.teacher.pasteContent}
          </label>
          <textarea
            value={courseContent}
            onChange={e => setCourseContent(e.target.value)}
            placeholder={dict.teacher.contentPlaceholder}
            className="w-full h-36 bg-surface-container-low border-none rounded-lg p-3 resize-none text-sm focus:ring-2 focus:ring-primary"
          />
          <div className="flex items-center gap-3 mt-3">
            <button
              onClick={handleImportCourse}
              disabled={!courseContent.trim()}
              className="px-5 py-2.5 bg-primary text-on-primary rounded-md font-semibold text-sm disabled:opacity-50 flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-sm">add_circle</span>
              {dict.teacher.importCourse}
            </button>
            {imported && (
              <p className="text-sm text-primary font-semibold flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">check_circle</span>
                Course created!
              </p>
            )}
          </div>
        </section>

        {/* Create Flashcard Deck */}
        <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm">
          <h2 className="text-xl font-bold text-on-surface mb-1">{dict.teacher.pushDeckTitle}</h2>
          <p className="text-sm text-on-surface-variant mb-4">Create a new flashcard deck to share with students.</p>
          <div className="flex gap-3">
            <input
              value={deckName}
              onChange={e => setDeckName(e.target.value)}
              placeholder="Deck name..."
              className="flex-1 bg-surface-container-low border-none rounded-lg p-3 text-sm focus:ring-2 focus:ring-primary"
            />
            <button
              onClick={handleCreateDeck}
              disabled={!deckName.trim()}
              className="px-5 py-2.5 bg-secondary text-on-secondary rounded-md font-semibold text-sm disabled:opacity-50"
            >
              Create
            </button>
          </div>
          {deckCreated && (
            <p className="text-sm text-primary font-semibold flex items-center gap-1 mt-2">
              <span className="material-symbols-outlined text-sm">check_circle</span>
              Deck created! Edit it from the Library.
            </p>
          )}
        </section>

        {/* Class Code */}
        <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm">
          <h2 className="text-xl font-bold text-on-surface mb-1">{dict.teacher.classCode}</h2>
          <p className="text-sm text-on-surface-variant mb-4">Generate a class code for students to join your session.</p>
          {classCode ? (
            <div className="flex items-center gap-4">
              <p className="text-4xl font-black tracking-[0.2em] text-primary">{classCode}</p>
              <button
                onClick={handleGenerateClassCode}
                className="text-sm text-on-surface-variant hover:text-on-surface font-medium flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-sm">refresh</span>
                New Code
              </button>
            </div>
          ) : (
            <button
              onClick={handleGenerateClassCode}
              className="px-5 py-2.5 bg-surface-container-high text-on-surface rounded-md font-semibold text-sm flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-sm">casino</span>
              {dict.teacher.createClass}
            </button>
          )}
        </section>
      </div>
    </>
  );
}
