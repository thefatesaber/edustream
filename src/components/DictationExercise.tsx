'use client';

import { useState, useRef } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

interface DictationExerciseProps {
  summary: string;
  dyslexia: boolean;
  onComplete: (accuracy: number, wpm: number) => void;
}

export default function DictationExercise({ summary, dyslexia, onComplete }: DictationExerciseProps) {
  const { dict } = useLanguage();
  const [typedText, setTypedText] = useState('');
  const startTime = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!startTime.current) startTime.current = Date.now();
    const val = e.target.value.slice(0, summary.length);
    setTypedText(val);
    if (val.length >= summary.length) {
      const elapsed = (Date.now() - (startTime.current ?? Date.now())) / 60000;
      const correct = val.split('').filter((ch, i) => ch === summary[i]).length;
      const accuracy = Math.round((correct / summary.length) * 100);
      const wpm = Math.round((val.length / 5) / Math.max(0.01, elapsed));
      onComplete(accuracy, wpm);
    }
  };

  return (
    <div className="relative">
      {dyslexia && (
        <p className="text-xs text-tertiary mb-2 font-medium">{dict.dictation.dyslexiaMode}</p>
      )}
      <div
        className={`font-mono select-none relative bg-surface-container-low p-4 rounded-lg min-h-32 cursor-text ${
          dyslexia ? 'tracking-widest leading-loose text-lg' : 'tracking-normal leading-relaxed'
        }`}
        onClick={() => textareaRef.current?.focus()}
      >
        {summary.split('').map((char, i) => (
          <span
            key={i}
            className={
              i < typedText.length
                ? typedText[i] === char
                  ? 'text-green-600'
                  : 'text-red-500 bg-red-50 rounded'
                : i === typedText.length
                  ? 'bg-primary/20'
                  : 'text-on-surface-variant'
            }
          >
            {char === ' ' ? '\u00a0' : char}
          </span>
        ))}
        <textarea
          ref={textareaRef}
          className="absolute inset-0 opacity-0 resize-none w-full h-full cursor-text"
          value={typedText}
          onChange={handleChange}
          autoFocus
          spellCheck={false}
        />
      </div>
      <p className="text-xs text-on-surface-variant mt-2 text-right">
        {typedText.length} / {summary.length}
      </p>
    </div>
  );
}
