'use client';

import { useState, useEffect, useCallback } from 'react';
import { Store } from '@/lib/store';
import type { SocialEvent, Participation } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';
import FriendList from '@/components/social/FriendList';
import Leaderboard from '@/components/social/Leaderboard';
import SocialEventCard from '@/components/social/SocialEventCard';
import InstitutionForm from '@/components/social/InstitutionForm';
import type { FriendData } from '@/lib/friends-api';

type Tab = 'friends' | 'events' | 'leaderboard' | 'institution';

export default function SocialPage() {
  const { lang } = useLanguage();
  const [tab, setTab] = useState<Tab>('friends');
  const [friends, setFriends] = useState<FriendData[]>([]);
  const [events, setEvents] = useState<SocialEvent[]>([]);
  const [participations, setParticipations] = useState<Participation[]>([]);
  const [showNewEvent, setShowNewEvent] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const hasMatricule = Store.getSettings().matricule;

  if (!hasMatricule) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-surface-container-high flex items-center justify-center">
          <span className="material-symbols-outlined text-on-surface-variant text-3xl">lock</span>
        </div>
        <h2 className="text-xl font-bold text-on-surface">
          {lang === 'fr' ? 'Connectez-vous avec Omnivox' : 'Connect with Omnivox'}
        </h2>
        <p className="text-sm text-on-surface-variant max-w-sm">
          {lang === 'fr'
            ? 'Les fonctionnalités sociales nécessitent un matricule. Reconnectez-vous via Omnivox dans les paramètres pour accéder au social.'
            : 'Social features require a matricule. Reconnect via Omnivox in settings to access social features.'}
        </p>
      </div>
    );
  }

  const loadEvents = useCallback(() => {
    setEvents(Store.getSocialEvents());
    setParticipations(Store.getParticipations());
  }, []);

  useEffect(() => { loadEvents(); }, [loadEvents]);

  const handleFriendsLoaded = useCallback((f: FriendData[]) => {
    setFriends(f);
  }, []);

  const tabs: { id: Tab; icon: string; label: string }[] = [
    { id: 'friends', icon: 'group', label: lang === 'fr' ? 'Amis' : 'Friends' },
    { id: 'events', icon: 'event', label: lang === 'fr' ? 'Événements' : 'Events' },
    { id: 'leaderboard', icon: 'leaderboard', label: lang === 'fr' ? 'Classement' : 'Leaderboard' },
    { id: 'institution', icon: 'school', label: lang === 'fr' ? 'Institution' : 'Institution' },
  ];

  return (
    <>
      <header className="mb-8">
        <h1 className="text-4xl font-extrabold tracking-tight text-on-surface mb-2">
          {lang === 'fr' ? 'Menu Social' : 'Social'}
        </h1>
        <p className="text-on-surface-variant">
          {lang === 'fr' ? 'Connectez-vous avec vos camarades de classe.' : 'Connect with your classmates.'}
        </p>
      </header>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all active:scale-95 ${
              tab === t.id
                ? 'bg-primary text-on-primary shadow-md'
                : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest'
            }`}
          >
            <span className="material-symbols-outlined text-base">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="max-w-2xl">
        {tab === 'friends' && (
          <FriendList onFriendsLoaded={handleFriendsLoaded} />
        )}

        {tab === 'events' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                onClick={() => setShowNewEvent(!showNewEvent)}
                className="flex items-center gap-1 px-3 py-1.5 bg-primary text-on-primary text-xs font-semibold rounded-lg hover:opacity-90 active:scale-95"
              >
                <span className="material-symbols-outlined text-sm">{showNewEvent ? 'close' : 'add'}</span>
                {lang === 'fr' ? 'Créer un événement' : 'Create Event'}
              </button>
            </div>
            {showNewEvent && (
              <div className="p-4 bg-surface-container-lowest rounded-xl border border-outline-variant space-y-3">
                <input
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder={lang === 'fr' ? 'Titre de l\'événement...' : 'Event title...'}
                  className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded p-2 text-sm"
                />
                <input
                  type="date"
                  value={newDate}
                  onChange={e => setNewDate(e.target.value)}
                  className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded p-2 text-sm"
                />
                <textarea
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                  placeholder={lang === 'fr' ? 'Description...' : 'Description...'}
                  rows={2}
                  className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded p-2 text-sm resize-none"
                />
                <button
                  onClick={() => {
                    if (!newTitle.trim() || !newDate) return;
                    Store.addSocialEvent({ title: newTitle.trim(), date: newDate, description: newDesc.trim(), participants: ['__self__'] });
                    setNewTitle(''); setNewDate(''); setNewDesc('');
                    setShowNewEvent(false);
                    loadEvents();
                  }}
                  disabled={!newTitle.trim() || !newDate}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary font-semibold rounded-lg text-xs hover:opacity-90 active:scale-95 disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-sm">check</span>
                  {lang === 'fr' ? 'Créer' : 'Create'}
                </button>
              </div>
            )}
            {events.length === 0 ? (
              <p className="text-sm text-on-surface-variant text-center py-8">
                {lang === 'fr' ? 'Aucun événement. Créez-en un!' : 'No events. Create one!'}
              </p>
            ) : (
              events.map(evt => (
                <SocialEventCard
                  key={evt.id}
                  event={evt}
                  joined={participations.some(p => p.eventId === evt.id)}
                  onUpdate={loadEvents}
                />
              ))
            )}
          </div>
        )}

        {tab === 'leaderboard' && (
          <Leaderboard friends={friends} />
        )}

        {tab === 'institution' && (
          <InstitutionForm />
        )}
      </div>
    </>
  );
}
