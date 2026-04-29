'use client';

import { useState, useEffect } from 'react';
import { Store } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';

export default function SessionCountdown() {
  const { lang } = useLanguage();
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const s = Store.getSettings();
    if (!s.sessionEndDate) return;
    setEndDate(s.sessionEndDate);
    const compute = () => {
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const end = new Date(s.sessionEndDate + 'T00:00:00');
      const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      setDaysLeft(diff);
    };
    compute();
    const interval = setInterval(compute, 60000);
    return () => clearInterval(interval);
  }, []);

  if (daysLeft === null || !endDate) return null;

  const isOver = daysLeft <= 0;

  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm">
      <span className="material-symbols-outlined text-primary text-2xl">timer</span>
      <div>
        {isOver ? (
          <p className="text-sm font-bold text-on-surface">
            {lang === 'fr' ? 'Session terminée' : 'Session ended'}
          </p>
        ) : (
          <>
            <p className="text-2xl font-extrabold text-primary leading-none">{daysLeft}</p>
            <p className="text-xs text-on-surface-variant">
              {lang === 'fr'
                ? `jour${daysLeft > 1 ? 's' : ''} avant la fin de session`
                : `day${daysLeft > 1 ? 's' : ''} until session ends`}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
