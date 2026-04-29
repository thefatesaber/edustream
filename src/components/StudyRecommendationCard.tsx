'use client';

import { useState, useEffect } from 'react';
import { getStudyRecommendation } from '@/lib/ai';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRouter } from 'next/navigation';

const REC_KEY = 'edustream_rec_date';

export default function StudyRecommendationCard() {
  const { dict, lang } = useLanguage();
  const router = useRouter();
  const [rec, setRec] = useState<{ course: string; reason: string; timeMinutes: number } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem(REC_KEY) === today) return;
    setLoading(true);
    getStudyRecommendation(lang).then(r => {
      if (r) { setRec(r); localStorage.setItem(REC_KEY, today); }
      setLoading(false);
    });
  }, [lang]);

  if (loading) return (
    <div className="col-span-12 h-20 bg-surface-container-lowest rounded-xl animate-pulse" />
  );
  if (!rec) return null;

  return (
    <div className="col-span-12 bg-surface-container-lowest rounded-xl p-5 shadow-sm flex items-start gap-4">
      <span className="material-symbols-outlined text-tertiary text-2xl mt-0.5">psychology</span>
      <div className="flex-1">
        <p className="font-semibold text-on-surface">{dict.smart.tonightTitle}</p>
        <p className="text-sm font-bold text-primary mt-1">{rec.course}</p>
        <p className="text-xs text-on-surface-variant">{rec.reason} · ~{rec.timeMinutes} min</p>
      </div>
      <button
        onClick={() => router.push('/courses')}
        className="px-3 py-1.5 bg-primary text-on-primary rounded-md text-sm font-semibold self-center whitespace-nowrap"
      >
        {dict.smart.openCourse}
      </button>
    </div>
  );
}
