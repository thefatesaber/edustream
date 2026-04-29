'use client';

import { useLanguage } from '@/contexts/LanguageContext';

interface XPBarProps {
  xp: number;
  streak: number;
  dailyMinutes: number;
  goalMinutes: number;
}

export default function XPBar({ xp, streak, dailyMinutes, goalMinutes }: XPBarProps) {
  const { dict, t } = useLanguage();
  const pct = Math.min(100, goalMinutes > 0 ? (dailyMinutes / goalMinutes) * 100 : 0);

  return (
    <div className="flex items-center gap-4 mb-6 p-4 bg-surface-container-lowest rounded-xl shadow-sm flex-wrap">
      <div className="flex items-center gap-1">
        <span className="text-xl">⭐</span>
        <span className="font-bold text-on-surface">{xp} {dict.profile.xp}</span>
      </div>
      <div className="flex items-center gap-1">
        <span className="text-xl">🔥</span>
        <span className="font-bold text-on-surface">{streak}</span>
        <span className="text-xs text-on-surface-variant">{dict.profile.streakDays}</span>
      </div>
      <div className="flex-1 min-w-32">
        <div className="flex justify-between text-xs text-on-surface-variant mb-1">
          <span>{t(dict.gamification.todayStudied, { minutes: dailyMinutes, goal: goalMinutes })}</span>
        </div>
        <div className="h-2 bg-surface-container-high rounded-full overflow-hidden">
          <div
            className="h-full bg-linear-to-r from-primary to-primary-container rounded-full transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
