'use client';

import { Store } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';
import type { FriendData } from '@/lib/friends-api';

interface Props {
  friends: FriendData[];
}

export default function Leaderboard({ friends }: Props) {
  const { lang } = useLanguage();
  const up = Store.getUserProgress();
  const settings = Store.getSettings();

  const entries = [
    ...friends.map(f => ({ name: f.displayName || f.matricule, avatar: f.avatar || '🧑‍🎓', xp: f.xp, isUser: false })),
    { name: settings.userName || (lang === 'fr' ? 'Moi' : 'Me'), avatar: settings.avatar || '⭐', xp: up.xp, isUser: true },
  ].sort((a, b) => b.xp - a.xp);

  const medals = ['🥇', '🥈', '🥉'];

  return (
    <div className="space-y-2">
      {entries.length <= 1 && (
        <p className="text-sm text-on-surface-variant text-center py-8">
          {lang === 'fr' ? 'Ajoutez des amis pour voir le classement!' : 'Add friends to see the leaderboard!'}
        </p>
      )}
      {entries.map((entry, i) => (
        <div
          key={i}
          className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
            entry.isUser
              ? 'bg-primary/10 border-primary/30 shadow-sm'
              : 'bg-surface-container-lowest border-outline-variant'
          }`}
        >
          <div className="w-8 text-center font-bold text-on-surface-variant text-sm">
            {i < 3 ? medals[i] : `#${i + 1}`}
          </div>
          <div className="w-9 h-9 rounded-full bg-primary-container flex items-center justify-center text-base">
            {entry.avatar}
          </div>
          <div className="flex-1 min-w-0">
            <p className={`font-semibold text-sm truncate ${entry.isUser ? 'text-primary' : 'text-on-surface'}`}>
              {entry.name} {entry.isUser ? (lang === 'fr' ? '(vous)' : '(you)') : ''}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold text-primary">{entry.xp}</p>
            <p className="text-[10px] text-on-surface-variant">XP</p>
          </div>
        </div>
      ))}
    </div>
  );
}
