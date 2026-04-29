'use client';

import type { SocialEvent, Friend } from '@/lib/store';
import { Store } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';

interface Props {
  event: SocialEvent;
  joined: boolean;
  onUpdate: () => void;
}

export default function SocialEventCard({ event, joined, onUpdate }: Props) {
  const { lang } = useLanguage();

  const handleToggle = () => {
    if (joined) Store.leaveEvent(event.id);
    else Store.joinEventWithParticipant(event.id);
    onUpdate();
  };

  const dateStr = new Date(event.date + 'T00:00:00').toLocaleDateString(
    lang === 'fr' ? 'fr-CA' : 'en-CA',
    { weekday: 'short', month: 'short', day: 'numeric' }
  );

  // Resolve participant IDs to friend names/avatars
  const friends = Store.getFriends();
  const settings = Store.getSettings();
  const participantDetails = event.participants.map(pid => {
    if (pid === '__self__') return { name: settings.userName || (lang === 'fr' ? 'Moi' : 'Me'), avatar: settings.avatar || '⭐' };
    const friend = friends.find((f: Friend) => f.id === pid);
    return friend ? { name: friend.name, avatar: friend.avatar } : null;
  }).filter(Boolean) as { name: string; avatar: string }[];

  return (
    <div className="p-4 bg-surface-container-lowest rounded-xl border border-outline-variant space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-on-surface text-sm">{event.title}</h3>
          <p className="text-xs text-on-surface-variant mt-0.5 flex items-center gap-1">
            <span className="material-symbols-outlined text-xs">calendar_month</span>
            {dateStr}
          </p>
        </div>
        <button
          onClick={handleToggle}
          className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg active:scale-95 transition-all ${
            joined
              ? 'bg-error/10 text-error hover:bg-error/20'
              : 'bg-primary text-on-primary hover:opacity-90'
          }`}
        >
          <span className="material-symbols-outlined text-sm">{joined ? 'close' : 'check'}</span>
          {joined
            ? (lang === 'fr' ? 'Quitter' : 'Leave')
            : (lang === 'fr' ? 'Participer' : 'Join')
          }
        </button>
      </div>
      <p className="text-xs text-on-surface-variant">{event.description}</p>
      <div className="space-y-2">
        <div className="flex items-center gap-1 text-xs text-on-surface-variant">
          <span className="material-symbols-outlined text-xs">group</span>
          {participantDetails.length} {lang === 'fr' ? 'participants' : 'participants'}
        </div>
        {participantDetails.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {participantDetails.map((p, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 bg-surface-container-high rounded-full text-[11px] text-on-surface-variant">
                <span className="text-xs">{p.avatar}</span>
                {p.name.split(' ')[0]}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
