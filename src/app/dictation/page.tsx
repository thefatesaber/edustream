'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Store } from '@/lib/store';
import type { Course } from '@/lib/store';
import { summarizeForDictation } from '@/lib/ai';
import DictationExercise from '@/components/DictationExercise';
import { useLanguage } from '@/contexts/LanguageContext';
import { useFelicitations } from '@/contexts/FelicitationsContext';

type Step = 'notes' | 'summary' | 'exercise' | 'results';

export default function DictationPage() {
  const router = useRouter();
  const { dict, lang } = useLanguage();
  const { showFelicitations } = useFelicitations();

  const [courseId, setCourseId] = useState('');
  const [course, setCourse] = useState<Course | null>(null);
  const [step, setStep] = useState<Step>('notes');
  const [notes, setNotes] = useState('');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [accuracy, setAccuracy] = useState(0);
  const [wpm, setWpm] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('courseId') ?? '';
    setCourseId(id);
    if (id) {
      const found = Store.getCourses().find(c => c.id === id);
      setCourse(found ?? null);
    }
  }, []);

  const handleSummarize = useCallback(async () => {
    if (!notes.trim()) return;
    setLoading(true);
    try {
      const diagnostics = Store.getDiagnostics();
      const result = await summarizeForDictation(notes, lang, diagnostics.dyslexia);
      setSummary(result);
      setStep('summary');
    } finally {
      setLoading(false);
    }
  }, [notes, lang]);

  const handleComplete = useCallback((acc: number, w: number) => {
    setAccuracy(acc);
    setWpm(w);
    if (courseId && course) {
      Store.addDictation({
        courseId,
        summary,
        accuracy: acc,
        wpm: w,
        completedAt: Date.now(),
      });
      const newXP = Store.addXP(Store.XP.DICTATION);
      void newXP;
      Store.addAchievement({
        type: 'dictation_done',
        courseId,
        courseName: course.name,
        earnedAt: Date.now(),
        medalIcon: 'record_voice_over',
      });
      showFelicitations(Store.XP.DICTATION, dict.gamification.dictationComplete);
    }
    setStep('results');
  }, [courseId, course, summary, showFelicitations, dict.gamification.dictationComplete]);

  const diagnostics = Store.getDiagnostics();

  return (
    <>
      <header className="mb-8">
        <button onClick={() => router.push('/courses')} className="flex items-center gap-1 text-sm text-on-surface-variant hover:text-on-surface mb-4">
          <span className="material-symbols-outlined text-sm">arrow_back</span>
          {dict.dictation.backToCourse}
        </button>
        <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">
          {dict.dictation.title}{course ? ` — ${course.name}` : ''}
        </h1>
      </header>

      <div className="max-w-2xl">
        {/* Step: Notes */}
        {step === 'notes' && (
          <div className="space-y-4">
            <label className="text-sm font-semibold text-on-surface-variant uppercase tracking-wider">
              {dict.dictation.enterNotes}
            </label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder={dict.dictation.notesPlaceholder}
              className="w-full h-48 bg-surface-container-low border-none rounded-lg p-4 resize-none focus:ring-2 focus:ring-primary text-on-surface"
            />
            <button
              onClick={handleSummarize}
              disabled={!notes.trim() || loading}
              className="w-full py-3 bg-primary text-on-primary rounded-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <><span className="material-symbols-outlined animate-spin text-sm">progress_activity</span> {dict.common.loading}</>
              ) : (
                <><span className="material-symbols-outlined text-sm">auto_awesome</span> {dict.dictation.summarize}</>
              )}
            </button>
          </div>
        )}

        {/* Step: Summary */}
        {step === 'summary' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-semibold text-on-surface mb-3">{dict.dictation.summaryTitle}</h2>
              <div className={`bg-surface-container-low rounded-lg p-4 text-on-surface ${diagnostics.dyslexia ? 'tracking-wider leading-loose text-lg' : ''}`}>
                {summary}
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep('notes')} className="flex-1 py-3 bg-surface-container-high text-on-surface rounded-lg font-semibold">
                {dict.dictation.tryAgain}
              </button>
              <button onClick={() => setStep('exercise')} className="flex-1 py-3 bg-primary text-on-primary rounded-lg font-semibold flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-sm">keyboard</span>
                {dict.dictation.startDictation}
              </button>
            </div>
          </div>
        )}

        {/* Step: Exercise */}
        {step === 'exercise' && (
          <div className="space-y-4">
            <p className="text-sm text-on-surface-variant">{dict.dictation.enterNotes}</p>
            <DictationExercise
              summary={summary}
              dyslexia={diagnostics.dyslexia}
              onComplete={handleComplete}
            />
          </div>
        )}

        {/* Step: Results */}
        {step === 'results' && (
          <div className="bg-surface-container-lowest rounded-xl p-8 shadow-sm text-center space-y-6">
            <div>
              <p className="text-5xl mb-2">{accuracy >= 90 ? '🏆' : accuracy >= 70 ? '🎯' : '📝'}</p>
              <h2 className="text-2xl font-bold text-on-surface">{dict.dictation.results}</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-surface-container-low rounded-lg p-4">
                <p className="text-3xl font-bold text-primary">{accuracy}%</p>
                <p className="text-sm text-on-surface-variant mt-1">{dict.dictation.accuracy}</p>
              </div>
              <div className="bg-surface-container-low rounded-lg p-4">
                <p className="text-3xl font-bold text-secondary">{wpm}</p>
                <p className="text-sm text-on-surface-variant mt-1">{dict.dictation.wpm}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setStep('notes'); setNotes(''); setSummary(''); }} className="flex-1 py-3 bg-surface-container-high text-on-surface rounded-lg font-semibold">
                {dict.dictation.tryAgain}
              </button>
              <button onClick={() => router.push('/courses')} className="flex-1 py-3 bg-primary text-on-primary rounded-lg font-semibold">
                {dict.dictation.backToCourse}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
