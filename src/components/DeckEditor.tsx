'use client';

import { useState, useEffect } from 'react';
import { Store } from '@/lib/store';
import type { Flashcard, FlashcardDeck } from '@/lib/store';
import Modal from './Modal';
import { useLanguage } from '@/contexts/LanguageContext';

interface DeckEditorProps {
  deckId: string;
  open: boolean;
  onClose: () => void;
}

export default function DeckEditor({ deckId, open, onClose }: DeckEditorProps) {
  const { dict } = useLanguage();
  const [deck, setDeck] = useState<FlashcardDeck | null>(null);

  const reload = () => setDeck(Store.getDeckById(deckId));

  useEffect(() => {
    if (open) reload();
  }, [open, deckId]);

  const handleAddCard = () => {
    Store.addCard(deckId, { front: '', back: '' });
    reload();
  };

  const handleUpdateCard = (cardId: string, field: 'front' | 'back', value: string) => {
    Store.updateCard(deckId, cardId, { [field]: value });
    reload();
  };

  const handleDeleteCard = (cardId: string) => {
    Store.deleteCard(deckId, cardId);
    reload();
  };

  if (!deck) return null;

  return (
    <Modal open={open} onClose={onClose} title={`${dict.game.editCards} — ${deck.name}`}>
      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
        {deck.cards.length === 0 && (
          <p className="text-sm text-on-surface-variant text-center py-4">{dict.game.addCard}</p>
        )}
        {deck.cards.map((card: Flashcard) => (
          <div key={card.id} className="flex gap-2 items-start">
            <input
              className="flex-1 bg-surface-container-low border-none rounded p-2 text-sm"
              placeholder={dict.game.cardFront}
              defaultValue={card.front}
              onBlur={e => handleUpdateCard(card.id, 'front', e.target.value)}
            />
            <input
              className="flex-1 bg-surface-container-low border-none rounded p-2 text-sm"
              placeholder={dict.game.cardBack}
              defaultValue={card.back}
              onBlur={e => handleUpdateCard(card.id, 'back', e.target.value)}
            />
            <button
              onClick={() => handleDeleteCard(card.id)}
              className="p-2 text-error hover:bg-error-container/20 rounded"
              title={dict.game.deleteCard}
            >
              <span className="material-symbols-outlined text-sm">delete</span>
            </button>
          </div>
        ))}
      </div>
      <div className="mt-4 flex gap-3">
        <button
          onClick={handleAddCard}
          className="flex-1 py-2.5 bg-surface-container-high text-on-surface rounded-md font-semibold text-sm flex items-center justify-center gap-1"
        >
          <span className="material-symbols-outlined text-sm">add</span>
          {dict.game.addCard}
        </button>
        <button
          onClick={onClose}
          className="flex-1 py-2.5 bg-primary text-on-primary rounded-md font-semibold text-sm"
        >
          {dict.common.save}
        </button>
      </div>
    </Modal>
  );
}
