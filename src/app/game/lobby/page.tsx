'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Store } from '@/lib/store';
import type { FlashcardDeck } from '@/lib/store';
import { generateCode } from '@/lib/gameCode';
import { useLanguage } from '@/contexts/LanguageContext';

const LOBBY_PREFIX = 'lobby_';

export default function GameLobbyPage() {
  const router = useRouter();
  const { dict, t } = useLanguage();

  const [deckId, setDeckId] = useState('');
  const [deck, setDeck] = useState<FlashcardDeck | null>(null);
  const [roomCode, setRoomCode] = useState('');
  const [joinInput, setJoinInput] = useState('');
  const [joinStatus, setJoinStatus] = useState<'idle' | 'joined' | 'invalid'>('idle');
  const [shareUrl, setShareUrl] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('deckId') ?? '';
    setDeckId(id);
    if (id) setDeck(Store.getDeckById(id));
  }, []);

  const handleGenerateCode = () => {
    const code = generateCode();
    sessionStorage.setItem(LOBBY_PREFIX + code, deckId);
    setRoomCode(code);
    const url = `${window.location.origin}/game?deckId=${deckId}&code=${code}`;
    setShareUrl(url);
  };

  const handleJoin = () => {
    const stored = sessionStorage.getItem(LOBBY_PREFIX + joinInput.toUpperCase());
    if (stored) {
      setJoinStatus('joined');
    } else {
      setJoinStatus('invalid');
    }
  };

  const handleStart = () => {
    router.push(`/game?deckId=${deckId}`);
  };

  return (
    <div className="max-w-lg mx-auto py-8">
      <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-on-surface-variant hover:text-on-surface mb-8">
        <span className="material-symbols-outlined text-sm">arrow_back</span>
        {dict.common.back}
      </button>

      <h1 className="text-3xl font-extrabold text-on-surface mb-2">{dict.game.lobbyTitle}</h1>
      {deck && <p className="text-on-surface-variant mb-8">{deck.name}</p>}

      {/* Host section */}
      <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm mb-6">
        <h2 className="font-semibold text-on-surface mb-4">{dict.game.generateCode}</h2>
        {roomCode ? (
          <div className="space-y-4">
            <div className="text-center">
              <p className="text-5xl font-black tracking-[0.2em] text-primary">{roomCode}</p>
              <p className="text-xs text-on-surface-variant mt-2">{dict.game.waitingPlayers}</p>
            </div>
            {shareUrl && (
              <div className="bg-surface-container-low rounded-lg p-3">
                <p className="text-xs text-on-surface-variant mb-1">{dict.game.shareUrl}</p>
                <p className="text-xs font-mono text-on-surface truncate">{shareUrl}</p>
                <button
                  onClick={() => navigator.clipboard.writeText(shareUrl)}
                  className="mt-2 text-xs text-primary font-semibold flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-xs">content_copy</span>
                  Copy
                </button>
              </div>
            )}
            <button
              onClick={handleStart}
              className="w-full py-3 bg-primary text-on-primary rounded-xl font-semibold flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined">play_arrow</span>
              {dict.game.startGame}
            </button>
          </div>
        ) : (
          <button
            onClick={handleGenerateCode}
            className="w-full py-3 bg-surface-container-high text-on-surface rounded-lg font-semibold flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined">casino</span>
            {dict.game.generateCode}
          </button>
        )}
      </div>

      {/* Join section */}
      <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm">
        <h2 className="font-semibold text-on-surface mb-4">{dict.game.joinCode}</h2>
        <div className="flex gap-2">
          <input
            value={joinInput}
            onChange={e => { setJoinInput(e.target.value.toUpperCase()); setJoinStatus('idle'); }}
            placeholder="ABC123"
            maxLength={6}
            className="flex-1 bg-surface-container-low border-none rounded-lg p-3 font-mono text-lg tracking-widest uppercase text-center"
          />
          <button
            onClick={handleJoin}
            disabled={joinInput.length < 4}
            className="px-4 py-2 bg-primary text-on-primary rounded-lg font-semibold disabled:opacity-50"
          >
            Join
          </button>
        </div>
        {joinStatus === 'joined' && (
          <p className="text-sm text-primary font-semibold mt-2 flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">check_circle</span>
            Ready!
          </p>
        )}
        {joinStatus === 'invalid' && (
          <p className="text-sm text-error font-semibold mt-2 flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">error</span>
            Invalid code.
          </p>
        )}
      </div>
    </div>
  );
}
