'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Store } from '@/lib/store';
import type { FlashcardDeck } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';
import DeckEditor from '@/components/DeckEditor';

export default function GamePage() {
  const router = useRouter();
  const { dict, t } = useLanguage();

  const [deckId, setDeckId] = useState('');
  const [deck, setDeck] = useState<FlashcardDeck | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('deckId') ?? '';
    setDeckId(id);
    if (id) {
      const found = Store.getDeckById(id);
      setDeck(found);
    }
  }, []);

  const endGame = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setGameOver(true);
    setStarted(false);
  }, []);

  useEffect(() => {
    if (!started) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { endGame(); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [started, endGame]);

  const handleStart = () => {
    setCurrentIndex(0);
    setScore(0);
    setWrong(0);
    setTimeLeft(60);
    setIsFlipped(false);
    setGameOver(false);
    setStarted(true);
  };

  const handleAnswer = (rating: 'easy' | 'medium' | 'hard') => {
    const correct = rating !== 'hard';
    if (correct) setScore(s => s + 1); else setWrong(w => w + 1);

    // Spaced repetition
    if (deck) {
      const card = deck.cards[currentIndex];
      const existing = Store.getCardReview(card.id);
      const ef = existing?.easeFactor ?? 2.5;
      const reps = existing?.repetitions ?? 0;
      const interval = existing?.interval ?? 1;
      let newEf = ef;
      let newInterval = interval;
      let newReps = reps;
      if (rating === 'easy') { newEf = Math.min(3.0, ef + 0.15); newInterval = Math.round(interval * newEf); newReps = reps + 1; }
      else if (rating === 'medium') { newInterval = Math.max(1, Math.round(interval * 1.0)); newReps = reps + 1; }
      else { newEf = Math.max(1.3, ef - 0.2); newInterval = 1; newReps = 0; }
      const nextDate = new Date(Date.now() + newInterval * 86400000).toISOString().slice(0, 10);
      Store.upsertCardReview({ cardId: card.id, deckId: deck.id, easeFactor: newEf, interval: newInterval, repetitions: newReps, nextReviewDate: nextDate, lastRating: rating, totalReviews: (existing?.totalReviews ?? 0) + 1 });
      // Update personal records
      const pr = Store.getPersonalRecords();
      pr.totalFlashcardsReviewed++;
      Store.set('personalRecords', pr);
    }

    setIsFlipped(false);
    const next = currentIndex + 1;
    if (!deck || next >= deck.cards.length) { endGame(); return; }
    setCurrentIndex(next);
  };

  const reloadDeck = () => {
    if (deckId) setDeck(Store.getDeckById(deckId));
  };

  if (!deck) {
    return (
      <div className="text-center py-20">
        <span className="material-symbols-outlined text-6xl text-outline mb-4">style</span>
        <p className="text-on-surface-variant">No deck found. Add flashcard resources from the Library.</p>
        <button onClick={() => router.push('/courses')} className="mt-4 px-4 py-2 bg-primary text-on-primary rounded-md font-semibold text-sm">
          Go to Library
        </button>
      </div>
    );
  }

  if (deck.cards.length === 0) {
    return (
      <div className="text-center py-20">
        <span className="material-symbols-outlined text-6xl text-outline mb-4">style</span>
        <p className="text-on-surface-variant mb-4">This deck has no cards yet.</p>
        <button onClick={() => setShowEditor(true)} className="px-4 py-2 bg-primary text-on-primary rounded-md font-semibold text-sm flex items-center gap-1 mx-auto">
          <span className="material-symbols-outlined text-sm">edit</span>
          {dict.game.editCards}
        </button>
        <DeckEditor deckId={deckId} open={showEditor} onClose={() => { setShowEditor(false); reloadDeck(); }} />
      </div>
    );
  }

  if (!started && !gameOver) {
    return (
      <div className="max-w-md mx-auto text-center py-12">
        <div className="text-5xl mb-4">🃏</div>
        <h1 className="text-3xl font-extrabold text-on-surface mb-2">{dict.game.title}</h1>
        <p className="text-on-surface-variant mb-2">{deck.name}</p>
        <p className="text-sm text-on-surface-variant mb-8">{deck.cards.length} cards · 60s timer</p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => setShowEditor(true)}
            className="px-4 py-2.5 bg-surface-container-high text-on-surface rounded-md font-semibold text-sm flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">edit</span>
            {dict.game.editCards}
          </button>
          <button
            onClick={handleStart}
            className="px-6 py-2.5 bg-primary text-on-primary rounded-md font-semibold text-sm flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">play_arrow</span>
            {dict.game.startGame}
          </button>
        </div>
        <DeckEditor deckId={deckId} open={showEditor} onClose={() => { setShowEditor(false); reloadDeck(); }} />
      </div>
    );
  }

  if (gameOver) {
    const total = score + wrong;
    const accuracy = total > 0 ? Math.round((score / total) * 100) : 0;
    return (
      <div className="max-w-md mx-auto text-center py-12">
        <p className="text-5xl mb-4">{accuracy >= 80 ? '🏆' : accuracy >= 50 ? '🎯' : '📝'}</p>
        <h2 className="text-3xl font-extrabold text-on-surface mb-6">{dict.game.gameOver}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-surface-container-low rounded-xl p-4">
            <p className="text-2xl font-bold text-primary">{score}</p>
            <p className="text-xs text-on-surface-variant">{dict.game.correct}</p>
          </div>
          <div className="bg-surface-container-low rounded-xl p-4">
            <p className="text-2xl font-bold text-error">{wrong}</p>
            <p className="text-xs text-on-surface-variant">{dict.game.wrong}</p>
          </div>
          <div className="bg-surface-container-low rounded-xl p-4">
            <p className="text-2xl font-bold text-secondary">{accuracy}%</p>
            <p className="text-xs text-on-surface-variant">Accuracy</p>
          </div>
        </div>
        <div className="flex gap-3 justify-center">
          <button onClick={() => router.push('/courses')} className="px-4 py-2.5 bg-surface-container-high text-on-surface rounded-md font-semibold text-sm">
            {dict.common.back}
          </button>
          <button onClick={handleStart} className="px-6 py-2.5 bg-primary text-on-primary rounded-md font-semibold text-sm flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">replay</span>
            {dict.game.playAgain}
          </button>
        </div>
      </div>
    );
  }

  const card = deck.cards[currentIndex];

  return (
    <div className="max-w-md mx-auto py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <p className="text-sm text-on-surface-variant">{t(dict.game.score, { score })} · {wrong} {dict.game.wrong.toLowerCase()}</p>
        <p className={`font-bold text-sm ${timeLeft <= 10 ? 'text-error' : 'text-on-surface-variant'}`}>
          {t(dict.game.timeLeft, { time: timeLeft })}
        </p>
      </div>

      {/* Progress */}
      <div className="w-full h-1.5 bg-surface-container-high rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-linear-to-r from-primary to-primary-container rounded-full transition-all"
          style={{ width: `${((currentIndex) / deck.cards.length) * 100}%` }}
        />
      </div>

      {/* Card */}
      <div
        className="relative w-full aspect-[4/3] cursor-pointer mb-6"
        style={{ perspective: '1000px' }}
        onClick={() => setIsFlipped(f => !f)}
      >
        <div
          className="absolute inset-0 transition-transform duration-500"
          style={{ transformStyle: 'preserve-3d', transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
        >
          {/* Front */}
          <div
            className="absolute inset-0 bg-surface-container-lowest rounded-2xl shadow-md flex flex-col items-center justify-center p-8"
            style={{ backfaceVisibility: 'hidden' }}
          >
            <span className="text-xs text-on-surface-variant uppercase tracking-wider mb-4">{dict.game.cardFront}</span>
            <p className="text-xl font-bold text-on-surface text-center">{card.front}</p>
            <p className="text-xs text-on-surface-variant mt-6">{dict.game.flip} →</p>
          </div>
          {/* Back */}
          <div
            className="absolute inset-0 bg-primary-container/30 rounded-2xl shadow-md flex flex-col items-center justify-center p-8"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            <span className="text-xs text-on-surface-variant uppercase tracking-wider mb-4">{dict.game.cardBack}</span>
            <p className="text-xl font-bold text-on-surface text-center">{card.back}</p>
          </div>
        </div>
      </div>

      {/* Answer buttons — Spaced Repetition */}
      {isFlipped && (
        <div className="flex gap-2">
          <button
            onClick={() => handleAnswer('hard')}
            className="flex-1 py-3 bg-error-container text-on-error-container rounded-xl font-semibold flex items-center justify-center gap-1 text-sm"
          >
            <span className="material-symbols-outlined text-base">close</span>
            {dict.spacedRep.hard}
          </button>
          <button
            onClick={() => handleAnswer('medium')}
            className="flex-1 py-3 bg-secondary-container text-on-secondary-container rounded-xl font-semibold flex items-center justify-center gap-1 text-sm"
          >
            <span className="material-symbols-outlined text-base">remove</span>
            {dict.spacedRep.medium}
          </button>
          <button
            onClick={() => handleAnswer('easy')}
            className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-semibold flex items-center justify-center gap-1 text-sm"
          >
            <span className="material-symbols-outlined text-base">check</span>
            {dict.spacedRep.easy}
          </button>
        </div>
      )}

      {/* Card counter */}
      <p className="text-center text-xs text-on-surface-variant mt-4">
        {currentIndex + 1} / {deck.cards.length}
      </p>
    </div>
  );
}
