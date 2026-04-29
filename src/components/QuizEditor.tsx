'use client';

import { useState, useEffect } from 'react';
import { Store } from '@/lib/store';
import type { QuizAttempt, QuizQuestion } from '@/lib/store';
import Modal from './Modal';
import { useLanguage } from '@/contexts/LanguageContext';

interface QuizEditorProps {
  quizId: string;
  open: boolean;
  onClose: () => void;
}

export default function QuizEditor({ quizId, open, onClose }: QuizEditorProps) {
  const { lang } = useLanguage();
  const [quiz, setQuiz] = useState<QuizAttempt | null>(null);

  const reload = () => setQuiz(Store.getQuizById(quizId));

  useEffect(() => { if (open) reload(); }, [open, quizId]);

  const updateQuestion = (idx: number, field: keyof QuizQuestion, value: string | string[] | number) => {
    if (!quiz) return;
    const questions = [...quiz.questions];
    questions[idx] = { ...questions[idx], [field]: value };
    Store.updateQuizAttempt(quizId, { questions, totalQuestions: questions.length });
    reload();
  };

  const updateOption = (qIdx: number, optIdx: number, value: string) => {
    if (!quiz) return;
    const questions = [...quiz.questions];
    const opts = [...questions[qIdx].options];
    opts[optIdx] = value;
    questions[qIdx] = { ...questions[qIdx], options: opts };
    Store.updateQuizAttempt(quizId, { questions });
    reload();
  };

  const addQuestion = () => {
    if (!quiz) return;
    const newQ: QuizQuestion = {
      id: 'q_' + Date.now(),
      question: '',
      type: 'mcq',
      options: ['', '', '', ''],
      correctIndex: 0,
    };
    const questions = [...quiz.questions, newQ];
    Store.updateQuizAttempt(quizId, { questions, totalQuestions: questions.length });
    reload();
  };

  const deleteQuestion = (idx: number) => {
    if (!quiz) return;
    const questions = quiz.questions.filter((_, i) => i !== idx);
    Store.updateQuizAttempt(quizId, { questions, totalQuestions: questions.length, completedAt: 0, answers: [], score: 0 });
    reload();
  };

  if (!quiz) return null;

  return (
    <Modal open={open} onClose={onClose} title={lang === 'fr' ? `Modifier le quiz (${quiz.questions.length} questions)` : `Edit Quiz (${quiz.questions.length} questions)`}>
      <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
        {quiz.questions.map((q, qIdx) => (
          <div key={q.id} className="p-4 bg-surface-container-low rounded-xl space-y-3">
            <div className="flex items-start gap-2">
              <span className="text-xs font-bold text-on-surface-variant mt-2 shrink-0">Q{qIdx + 1}</span>
              <input
                className="flex-1 bg-surface-container-lowest border border-outline-variant/50 rounded-lg p-2 text-sm outline-none focus:border-primary"
                placeholder={lang === 'fr' ? 'Question...' : 'Question...'}
                defaultValue={q.question}
                onBlur={e => updateQuestion(qIdx, 'question', e.target.value)}
              />
              <button onClick={() => deleteQuestion(qIdx)} className="p-1.5 text-error hover:bg-error-container/20 rounded-lg shrink-0" title="Delete">
                <span className="material-symbols-outlined text-sm">delete</span>
              </button>
            </div>

            {/* Type selector */}
            <div className="flex gap-2">
              <button onClick={() => {
                updateQuestion(qIdx, 'type', 'mcq');
                if (q.options.length < 4) updateQuestion(qIdx, 'options', ['', '', '', '']);
              }} className={`px-3 py-1 rounded-lg text-xs font-semibold ${q.type === 'mcq' ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant'}`}>
                {lang === 'fr' ? 'QCM' : 'MCQ'}
              </button>
              <button onClick={() => {
                updateQuestion(qIdx, 'type', 'truefalse');
                updateQuestion(qIdx, 'options', lang === 'fr' ? ['Vrai', 'Faux'] : ['True', 'False']);
              }} className={`px-3 py-1 rounded-lg text-xs font-semibold ${q.type === 'truefalse' ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant'}`}>
                {lang === 'fr' ? 'Vrai/Faux' : 'True/False'}
              </button>
            </div>

            {/* Options */}
            <div className="space-y-1.5">
              {q.options.map((opt, optIdx) => (
                <div key={optIdx} className="flex items-center gap-2">
                  <button
                    onClick={() => updateQuestion(qIdx, 'correctIndex', optIdx)}
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                      q.correctIndex === optIdx ? 'border-green-500 bg-green-500 text-white' : 'border-outline-variant text-transparent'
                    }`}
                  >
                    <span className="material-symbols-outlined text-xs">check</span>
                  </button>
                  {q.type === 'truefalse' ? (
                    <span className="text-sm text-on-surface">{opt}</span>
                  ) : (
                    <input
                      className="flex-1 bg-surface-container-lowest border border-outline-variant/50 rounded-lg p-2 text-sm outline-none focus:border-primary"
                      placeholder={`${lang === 'fr' ? 'Option' : 'Option'} ${optIdx + 1}`}
                      defaultValue={opt}
                      onBlur={e => updateOption(qIdx, optIdx, e.target.value)}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex gap-3">
        <button onClick={addQuestion} className="flex-1 py-2.5 bg-surface-container-high text-on-surface rounded-xl font-semibold text-sm flex items-center justify-center gap-1">
          <span className="material-symbols-outlined text-sm">add</span>
          {lang === 'fr' ? 'Ajouter une question' : 'Add Question'}
        </button>
        <button onClick={onClose} className="flex-1 py-2.5 bg-primary text-on-primary rounded-xl font-semibold text-sm">
          {lang === 'fr' ? 'Terminé' : 'Done'}
        </button>
      </div>
    </Modal>
  );
}
