'use client';

import { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  searchUser,
  getFriendList,
  sendFriendRequest,
  cancelFriendRequest,
  respondToRequest,
  removeFriend,
  type FriendData,
  type IncomingRequest,
  type OutgoingRequest,
} from '@/lib/friends-api';

interface Props {
  onFriendsLoaded: (friends: FriendData[]) => void;
}

export default function FriendList({ onFriendsLoaded }: Props) {
  const { lang } = useLanguage();
  const [friends, setFriends] = useState<FriendData[]>([]);
  const [incoming, setIncoming] = useState<IncomingRequest[]>([]);
  const [outgoing, setOutgoing] = useState<OutgoingRequest[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FriendData[]>([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadFriends = useCallback(async () => {
    const data = await getFriendList();
    setFriends(data.friends);
    setIncoming(data.incomingRequests);
    setOutgoing(data.outgoingRequests);
    onFriendsLoaded(data.friends);
    setLoading(false);
  }, [onFriendsLoaded]);

  useEffect(() => { loadFriends(); }, [loadFriends]);

  const handleSearch = async () => {
    if (searchQuery.length < 2) { setSearchResults([]); return; }
    setSearching(true);
    const results = await searchUser(searchQuery);
    // Filter out existing friends and pending requests
    const friendIds = new Set(friends.map(f => f.matricule));
    const outIds = new Set(outgoing.map(o => o.toMatricule));
    setSearchResults(results.filter(r => !friendIds.has(r.matricule) && !outIds.has(r.matricule)));
    setSearching(false);
  };

  const handleSendRequest = async (targetMatricule: string) => {
    const result = await sendFriendRequest(targetMatricule);
    if (result.success) {
      setSearchResults(prev => prev.filter(r => r.matricule !== targetMatricule));
      await loadFriends();
    }
  };

  const handleAccept = async (fromMatricule: string) => {
    await respondToRequest(fromMatricule, 'accept');
    await loadFriends();
  };

  const handleDecline = async (fromMatricule: string) => {
    await respondToRequest(fromMatricule, 'decline');
    await loadFriends();
  };

  const handleCancel = async (toMatricule: string) => {
    await cancelFriendRequest(toMatricule);
    await loadFriends();
  };

  const handleRemove = async (friendMatricule: string) => {
    await removeFriend(friendMatricule);
    await loadFriends();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <svg className="animate-spin h-6 w-6 text-primary" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3V4a10 10 0 100 20v-2a8 8 0 01-8-8z" />
        </svg>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search by matricule */}
      <div className="space-y-3">
        <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
          {lang === 'fr' ? 'Ajouter un ami par matricule' : 'Add friend by matricule'}
        </p>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg">search</span>
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder={lang === 'fr' ? 'Entrer un matricule...' : 'Enter matricule...'}
              className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-lg p-2.5 pl-10 text-sm"
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={searchQuery.length < 2 || searching}
            className="px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-semibold hover:opacity-90 active:scale-95 disabled:opacity-50"
          >
            {searching ? '...' : (lang === 'fr' ? 'Chercher' : 'Search')}
          </button>
        </div>

        {/* Search results */}
        {searchResults.length > 0 && (
          <div className="space-y-2">
            {searchResults.map(user => (
              <div key={user.matricule} className="flex items-center gap-3 p-3 bg-surface-container-lowest rounded-xl border border-outline-variant">
                <div className="w-9 h-9 rounded-full bg-primary-container flex items-center justify-center text-base">
                  {user.avatar || '🧑‍🎓'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-on-surface text-sm truncate">{user.displayName || user.matricule}</p>
                  <p className="text-xs text-on-surface-variant">{user.matricule} · {user.xp} XP</p>
                </div>
                <button
                  onClick={() => handleSendRequest(user.matricule)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-primary text-on-primary text-xs font-semibold rounded-lg hover:opacity-90 active:scale-95"
                >
                  <span className="material-symbols-outlined text-sm">person_add</span>
                  {lang === 'fr' ? 'Ajouter' : 'Add'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Incoming requests */}
      {incoming.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
            {lang === 'fr' ? `Demandes reçues (${incoming.length})` : `Incoming requests (${incoming.length})`}
          </p>
          {incoming.map(req => (
            <div key={req.fromMatricule} className="flex items-center gap-3 p-3 bg-primary/5 rounded-xl border border-primary/20">
              <div className="w-9 h-9 rounded-full bg-primary-container flex items-center justify-center text-base">
                {req.fromAvatar || '🧑‍🎓'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-on-surface text-sm truncate">{req.fromName || req.fromMatricule}</p>
                <p className="text-xs text-on-surface-variant">{req.fromMatricule}</p>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => handleAccept(req.fromMatricule)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-primary text-on-primary text-xs font-semibold rounded-lg hover:opacity-90 active:scale-95"
                >
                  <span className="material-symbols-outlined text-sm">check</span>
                  {lang === 'fr' ? 'Accepter' : 'Accept'}
                </button>
                <button
                  onClick={() => handleDecline(req.fromMatricule)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-error/10 text-error text-xs font-semibold rounded-lg hover:bg-error/20 active:scale-95"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Outgoing requests */}
      {outgoing.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
            {lang === 'fr' ? `Demandes envoyées (${outgoing.length})` : `Sent requests (${outgoing.length})`}
          </p>
          {outgoing.map(req => (
            <div key={req.toMatricule} className="flex items-center gap-3 p-3 bg-surface-container-lowest rounded-xl border border-outline-variant">
              <div className="w-9 h-9 rounded-full bg-surface-container-high flex items-center justify-center">
                <span className="material-symbols-outlined text-on-surface-variant text-base">hourglass_top</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-on-surface text-sm truncate">{req.toName || req.toMatricule}</p>
                <p className="text-xs text-on-surface-variant">{lang === 'fr' ? 'En attente...' : 'Pending...'}</p>
              </div>
              <button
                onClick={() => handleCancel(req.toMatricule)}
                className="px-3 py-1.5 bg-surface-container-high text-on-surface-variant text-xs font-semibold rounded-lg hover:bg-surface-container-highest active:scale-95"
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Friends list */}
      <div className="space-y-3">
        <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
          {friends.length} {lang === 'fr' ? 'amis' : 'friends'}
        </p>
        {friends.length === 0 ? (
          <p className="text-sm text-on-surface-variant text-center py-8">
            {lang === 'fr' ? 'Aucun ami pour le moment. Cherchez par matricule pour en ajouter!' : 'No friends yet. Search by matricule to add some!'}
          </p>
        ) : (
          friends.map(f => (
            <div key={f.matricule} className="flex items-center gap-3 p-3 bg-surface-container-lowest rounded-xl border border-outline-variant">
              <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center text-lg">
                {f.avatar || '🧑‍🎓'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-on-surface text-sm truncate">{f.displayName || f.matricule}</p>
                <div className="flex items-center gap-3 text-xs text-on-surface-variant">
                  <span>{f.xp} XP</span>
                  <span className="flex items-center gap-0.5">
                    <span className="material-symbols-outlined text-xs">local_fire_department</span>
                    {f.streak}
                  </span>
                </div>
              </div>
              <button onClick={() => handleRemove(f.matricule)} className="p-1 hover:bg-error/10 rounded text-error">
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
