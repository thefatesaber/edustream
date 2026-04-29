'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Store } from '@/lib/store';
import { interpretMessage, generateFlashcards, generateQuiz } from '@/lib/ai';
import type { AIAction } from '@/lib/ai';
import { useLanguage } from '@/contexts/LanguageContext';

interface Bubble {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export default function AISidebar() {
  const { dict, t } = useLanguage();
  const [input, setInput] = useState('');
  const [bubbles, setBubbles] = useState<Bubble[]>([
    { role: 'system', content: dict.ai.greeting }
  ]);
  const [loading, setLoading] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  // Load chat history on mount
  useEffect(() => {
    const history = Store.getChatHistory();
    if (history.length > 0) {
      setBubbles(prev => [
        prev[0],
        ...history.map(m => ({ role: m.role as Bubble['role'], content: m.content }))
      ]);
    }
  }, []);

  // Update greeting bubble when language changes
  useEffect(() => {
    setBubbles(prev => prev.map((b, i) => i === 0 ? { ...b, content: dict.ai.greeting } : b));
  }, [dict]);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' });
  }, [bubbles, loading]);

  const executeAction = useCallback(async (action: AIAction) => {
    const lang = Store.getSettings().language ?? 'fr';
    const courses = Store.getCourses();

    if (action.type === 'flashcards' && action.courseId) {
      const course = courses.find(c => c.id === action.courseId);
      if (!course) { setBubbles(prev => [...prev, { role: 'assistant', content: action.text }]); return; }
      const count = action.count || 10;
      setBubbles(prev => [...prev, { role: 'assistant', content: lang === 'fr' ? `Je génère ${count} fiches pour "${course.name}"...` : `Generating ${count} flashcards for "${course.name}"...` }]);
      const cards = await generateFlashcards({ courseName: course.name, courseDescription: course.description, count, lang });
      if (cards.length > 0) {
        Store.addDeck({ name: `${course.name} — AI (${cards.length})`, courseId: course.id, cards: cards.map((c, i) => ({ id: 'card_ai_' + Date.now() + '_' + i, front: c.front, back: c.back })) });
        const msg = lang === 'fr' ? `J'ai créé ${cards.length} fiches pour "${course.name}". Cours > Flashcards pour les voir!` : `Created ${cards.length} flashcards for "${course.name}". Check course > Flashcards!`;
        setBubbles(prev => [...prev.slice(0, -1), { role: 'assistant', content: msg }]);
      } else {
        setBubbles(prev => [...prev.slice(0, -1), { role: 'assistant', content: lang === 'fr' ? 'Désolé, je n\'ai pas pu générer les fiches.' : 'Sorry, couldn\'t generate flashcards.' }]);
      }

    } else if (action.type === 'quiz' && action.courseId) {
      const course = courses.find(c => c.id === action.courseId);
      if (!course) { setBubbles(prev => [...prev, { role: 'assistant', content: action.text }]); return; }
      const count = action.count || 5;
      setBubbles(prev => [...prev, { role: 'assistant', content: lang === 'fr' ? `Je génère ${count} questions pour "${course.name}"...` : `Generating ${count} questions for "${course.name}"...` }]);
      const questions = await generateQuiz({ courseName: course.name, courseDescription: course.description, questionCount: count, lang, quizType: action.quizType || 'mixed' });
      if (questions.length > 0) {
        const quizQuestions = questions.map((q, i) => ({ ...q, id: 'q_ai_' + Date.now() + '_' + i }));
        Store.addQuizAttempt({ courseId: course.id, questions: quizQuestions, answers: [], score: 0, totalQuestions: quizQuestions.length, completedAt: 0, timeSeconds: 0 });
        const msg = lang === 'fr' ? `Quiz de ${questions.length} questions créé pour "${course.name}". Cours > Quiz pour jouer!` : `${questions.length}-question quiz created for "${course.name}". Course > Quiz to play!`;
        setBubbles(prev => [...prev.slice(0, -1), { role: 'assistant', content: msg }]);
      } else {
        setBubbles(prev => [...prev.slice(0, -1), { role: 'assistant', content: lang === 'fr' ? 'Désolé, je n\'ai pas pu générer le quiz.' : 'Sorry, couldn\'t generate quiz.' }]);
      }

    } else if (action.type === 'add_event' && action.eventTitle && action.eventDay) {
      Store.addEvent({
        title: action.eventTitle,
        day: action.eventDay,
        startHour: action.eventStartHour || 9,
        duration: action.eventDuration || 1,
        color: '#6366f1',
      });
      setBubbles(prev => [...prev, { role: 'assistant', content: action.text }]);

    } else if (action.type === 'delete_event' && action.eventId) {
      Store.deleteEvent(action.eventId);
      setBubbles(prev => [...prev, { role: 'assistant', content: action.text }]);

    } else if (action.type === 'add_deadline' && action.deadlineTitle && action.deadlineDueDate) {
      Store.addDeadline({
        title: action.deadlineTitle,
        dueDate: action.deadlineDueDate,
        course: action.deadlineCourse || '',
        done: false,
      });
      setBubbles(prev => [...prev, { role: 'assistant', content: action.text }]);

    } else if (action.type === 'toggle_deadline' && action.deadlineId) {
      Store.toggleDeadlineDone(action.deadlineId);
      setBubbles(prev => [...prev, { role: 'assistant', content: action.text }]);

    } else if (action.type === 'add_note' && action.courseId && action.noteTitle) {
      Store.addResource({
        title: action.noteTitle,
        type: 'notes',
        category: '',
        courseId: action.courseId,
        description: action.noteContent || '',
        icon: 'description',
        iconBg: 'bg-blue-100',
        iconColor: 'text-blue-600',
      });
      setBubbles(prev => [...prev, { role: 'assistant', content: action.text }]);

    } else {
      setBubbles(prev => [...prev, { role: 'assistant', content: action.text }]);
    }
  }, []);

  const handleSend = useCallback(async (message?: string) => {
    const msg = message || input.trim();
    if (!msg || loading) return;
    setInput('');

    setBubbles(prev => [...prev, { role: 'user', content: msg }]);
    setLoading(true);

    const action = await interpretMessage(msg);
    await executeAction(action);

    setLoading(false);
  }, [input, loading, executeAction]);

  const handleClear = () => {
    Store.clearChat();
    setBubbles([{ role: 'system', content: dict.ai.greeting }]);
  };

  const handleQuickAction = (action: 'summarize' | 'insights' | 'schedule') => {
    const courses = Store.getCourses();
    let prompt: string;
    switch (action) {
      case 'summarize': prompt = t(dict.ai.promptSummarize, { name: courses[0]?.name || 'Biology' }); break;
      case 'insights': prompt = dict.ai.promptInsights; break;
      case 'schedule': prompt = dict.ai.promptPlan; break;
    }
    handleSend(prompt);
  };

  const formatContent = (content: string) => {
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code class="bg-[var(--color-surface-container-high)] px-1 rounded text-xs">$1</code>')
      .replace(/\n/g, '<br>');
  };

  const quickActionItems = [
    { action: 'summarize' as const, icon: 'auto_stories', label: dict.ai.summarize },
    { action: 'insights' as const, icon: 'query_stats', label: dict.ai.insights },
    { action: 'schedule' as const, icon: 'edit_note', label: dict.ai.optimize },
  ];

  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
    {/* Mobile floating button */}
    <button
      onClick={() => setMobileOpen(true)}
      className="md:hidden fixed bottom-20 right-4 z-50 w-14 h-14 rounded-full bg-primary text-white shadow-lg flex items-center justify-center active:scale-95 transition-transform"
    >
      <span className="material-symbols-outlined text-2xl">smart_toy</span>
    </button>

    {/* Mobile backdrop */}
    {mobileOpen && (
      <div className="md:hidden fixed inset-0 bg-black/40 z-[60]" onClick={() => setMobileOpen(false)} />
    )}

    <aside className={`
      fixed right-0 h-full flex-col p-4 bg-[var(--color-surface-container-low)] shadow-sm font-[family-name:var(--font-sans)] text-sm border-l border-[var(--color-outline-variant)]
      w-[85vw] max-w-80
      transition-transform duration-300 ease-in-out
      top-0 z-[1000] md:top-[60px] md:h-[calc(100vh-60px)] md:z-40
      ${mobileOpen ? 'flex translate-x-0' : 'max-md:translate-x-full max-md:pointer-events-none md:flex'}
    `}>
      <div className="pt-16 md:pt-4 pb-4 flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-white shadow-lg">
            <span className="material-symbols-outlined text-2xl">smart_toy</span>
          </div>
          <div>
            <h2 className="font-bold text-[var(--color-primary)] leading-tight font-[family-name:var(--font-headline)]">{dict.ai.title}</h2>
            <p className="text-[10px] text-[var(--color-on-surface-variant)]">{dict.ai.poweredBy}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={handleClear} className="p-1.5 hover:bg-[var(--color-surface-container-high)] rounded-md transition-colors" title={dict.ai.clearChat}>
            <span className="material-symbols-outlined text-[var(--color-outline)] text-lg">delete_sweep</span>
          </button>
          <button onClick={() => setMobileOpen(false)} className="md:hidden p-1.5 hover:bg-[var(--color-surface-container-high)] rounded-md transition-colors">
            <span className="material-symbols-outlined text-[var(--color-outline)] text-lg">close</span>
          </button>
        </div>
      </div>

      {/* Chat */}
      <div ref={chatRef} className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1">
        {bubbles.map((b, i) => (
          <div key={i} className={
            b.role === 'user'
              ? 'p-3 bg-primary/10 rounded-lg ml-6'
              : 'p-3 bg-[var(--color-surface-container-lowest)] shadow-sm rounded-lg border border-[var(--color-outline-variant)]'
          }>
            <p
              className={`text-xs leading-relaxed ${b.role === 'user' ? 'text-primary' : 'text-[var(--color-on-surface)]'}`}
              dangerouslySetInnerHTML={{ __html: b.role === 'user' ? b.content : formatContent(b.content) }}
            />
          </div>
        ))}

        {loading && (
          <div className="p-3 bg-[var(--color-surface-container-lowest)] shadow-sm rounded-lg border border-[var(--color-outline-variant)]">
            <div className="flex gap-1 items-center">
              <div className="w-2 h-2 bg-[var(--color-outline)] rounded-full animate-bounce" />
              <div className="w-2 h-2 bg-[var(--color-outline)] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
              <div className="w-2 h-2 bg-[var(--color-outline)] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
            </div>
          </div>
        )}

        {/* Quick Actions - show only when few messages */}
        {bubbles.length <= 1 && (
          <div className="space-y-2">
            <p className="text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase tracking-widest px-1">{dict.ai.quickActions}</p>
            {quickActionItems.map(qa => (
              <button
                key={qa.action}
                onClick={() => handleQuickAction(qa.action)}
                className="w-full text-left p-3 hover:translate-x-1 transition-transform duration-200 text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container-high)] rounded-lg flex items-center gap-2 group"
              >
                <span className="material-symbols-outlined text-[var(--color-primary)] group-hover:scale-110 transition-transform">{qa.icon}</span>
                <span>{qa.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Input */}
      <div className="mt-auto space-y-3">
        <div className="relative focus-within:ring-2 focus-within:ring-primary/20 rounded-lg overflow-hidden">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
            className="w-full bg-[var(--color-surface-container-lowest)] border-0 focus:ring-0 text-sm p-3 pr-10 resize-none h-20 placeholder-[var(--color-outline)] text-[var(--color-on-surface)]"
            placeholder={dict.ai.placeholder}
          />
          <button
            onClick={() => handleSend()}
            className="absolute bottom-2 right-2 p-1.5 bg-[var(--color-primary)] text-[var(--color-on-primary)] rounded-md hover:opacity-90 transition-colors active:scale-95"
          >
            <span className="material-symbols-outlined text-sm">send</span>
          </button>
        </div>
      </div>
    </aside>
    </>
  );
}
