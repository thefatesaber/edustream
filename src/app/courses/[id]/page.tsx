'use client';

import { use, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Store } from '@/lib/store';
import type { Course, Resource, OmnivoxDocument, FlashcardDeck, Deadline, QuizQuestion, QuizAttempt } from '@/lib/store';
import { generateFlashcards, generateQuiz } from '@/lib/ai';
import { useLanguage } from '@/contexts/LanguageContext';
import { useFelicitations } from '@/contexts/FelicitationsContext';
import Modal from '@/components/Modal';
import DeckEditor from '@/components/DeckEditor';
import QuizEditor from '@/components/QuizEditor';

type Tab = 'overview' | 'documents' | 'notes' | 'videos' | 'quizzes' | 'flashcards';

export default function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { dict, t, lang } = useLanguage();
  const { showFelicitations } = useFelicitations();

  const [course, setCourse] = useState<Course | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [documents, setDocuments] = useState<OmnivoxDocument[]>([]);
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [tab, setTab] = useState<Tab>('overview');

  // Add resource modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addType, setAddType] = useState('notes');
  const [addFileName, setAddFileName] = useState('');

  // Deck editor
  const [editingDeckId, setEditingDeckId] = useState<string | null>(null);

  // AI flashcard generation
  const [showGenModal, setShowGenModal] = useState(false);
  const [genCount, setGenCount] = useState(10);
  const [generating, setGenerating] = useState(false);
  const [genResult, setGenResult] = useState<{ front: string; back: string }[] | null>(null);

  // Quiz engine
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [quizDone, setQuizDone] = useState(false);
  const [quizGenerating, setQuizGenerating] = useState(false);
  const [quizStartTime, setQuizStartTime] = useState(0);
  const [quizHistory, setQuizHistory] = useState<QuizAttempt[]>([]);
  const [playingQuizId, setPlayingQuizId] = useState<string | null>(null);
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);

  const load = useCallback(() => {
    const courses = Store.getCourses();
    const c = courses.find(x => x.id === id);
    if (!c) return;
    setCourse(c);
    setResources(Store.getResourcesByCourse(id));
    setDecks(Store.getDecksByCourse(id));
    setQuizHistory(Store.getQuizAttemptsByCourse(id));
    setDeadlines(Store.getDeadlines().filter(d =>
      d.course.includes(c.name) || c.name.includes(d.course)
    ));
    if (c.courseCode) {
      setDocuments(Store.getDocumentsByCourseCode(c.courseCode));
    } else {
      // try matching by name
      const allDocs = Store.getDocuments();
      setDocuments(allDocs.filter(d => c.name.includes(d.courseCode) || d.courseName.includes(c.name)));
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (!course) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <span className="material-symbols-outlined text-6xl text-outline mb-4">search_off</span>
        <p className="text-on-surface-variant">{lang === 'fr' ? 'Cours introuvable.' : 'Course not found.'}</p>
        <button onClick={() => router.push('/courses')} className="mt-4 px-5 py-2 bg-primary text-on-primary rounded-xl font-semibold text-sm">
          {dict.common.back}
        </button>
      </div>
    );
  }

  const completeModule = () => {
    const newProgress = Math.min(100, course.progress + Math.ceil(100 / course.totalModules));
    const { xpGained } = Store.updateCourseProgress(course.id, newProgress);
    if (xpGained > 0) showFelicitations(xpGained, dict.gamification.moduleComplete);
    load();
  };

  const handleAddResource = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const type = addType;
    const title = fd.get('title') as string;

    if (type === 'flashcards') {
      const newDeck = Store.addDeck({ name: title, courseId: course.id, cards: [] });
      setShowAddModal(false);
      setAddFileName('');
      load();
      setEditingDeckId(newDeck.id);
      setTab('flashcards');
      return;
    }

    const iconMap: Record<string, { icon: string; bg: string; color: string }> = {
      notes: { icon: 'description', bg: 'bg-blue-100', color: 'text-blue-600' },
      pdf: { icon: 'picture_as_pdf', bg: 'bg-red-100', color: 'text-red-600' },
      video: { icon: 'play_circle', bg: 'bg-purple-100', color: 'text-purple-600' },
      quiz: { icon: 'quiz', bg: 'bg-green-100', color: 'text-green-600' },
    };
    const ic = iconMap[type] || iconMap.notes;
    const desc = type === 'quiz'
      ? (fd.get('quizType') as string || '')
      : addFileName || (fd.get('desc') as string) || undefined;
    Store.addResource({
      title, type, category: course.category, courseId: course.id,
      description: desc, icon: ic.icon, iconBg: ic.bg, iconColor: ic.color,
    });
    setShowAddModal(false);
    setAddFileName('');
    load();
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setGenResult(null);
    const cards = await generateFlashcards({
      courseName: course.name,
      courseDescription: course.description,
      count: genCount,
      lang,
    });
    setGenResult(cards);
    setGenerating(false);
  };

  const saveGeneratedDeck = () => {
    if (!genResult || genResult.length === 0) return;
    Store.addDeck({
      name: `${course.name} — AI (${genResult.length})`,
      courseId: course.id,
      cards: genResult.map((c, i) => ({ id: 'card_gen_' + Date.now() + '_' + i, front: c.front, back: c.back })),
    });
    setShowGenModal(false);
    setGenResult(null);
    load();
    setTab('flashcards');
  };

  // Quiz handlers
  const startQuiz = async () => {
    setQuizGenerating(true);
    const questions = await generateQuiz({ courseName: course.name, courseDescription: course.description, questionCount: 5, lang });
    if (questions.length > 0) {
      setQuizQuestions(questions.map((q, i) => ({ ...q, id: 'q_' + i })));
      setQuizIndex(0); setQuizAnswers([]); setQuizDone(false);
      setQuizStartTime(Date.now());
      setShowQuiz(true);
    }
    setQuizGenerating(false);
  };

  const answerQuiz = (ansIdx: number) => {
    const newAnswers = [...quizAnswers, ansIdx];
    setQuizAnswers(newAnswers);
    if (quizIndex + 1 >= quizQuestions.length) {
      const score = newAnswers.reduce((s, a, i) => s + (a === quizQuestions[i].correctIndex ? 1 : 0), 0);
      const timeSeconds = Math.round((Date.now() - quizStartTime) / 1000);
      if (playingQuizId) {
        // Update existing quiz attempt
        const allAttempts = Store.getQuizAttempts();
        const existing = allAttempts.find(q => q.id === playingQuizId);
        if (existing) {
          existing.answers = newAnswers;
          existing.score = score;
          existing.completedAt = Date.now();
          existing.timeSeconds = timeSeconds;
          Store.set('quizAttempts', allAttempts);
        }
      } else {
        Store.addQuizAttempt({ courseId: course.id, questions: quizQuestions, answers: newAnswers, score, totalQuestions: quizQuestions.length, completedAt: Date.now(), timeSeconds });
      }
      Store.addXP(Store.XP.QUIZ);
      Store.addStudySession({ date: new Date().toISOString().slice(0, 10), courseId: course.id, minutes: Math.max(1, Math.round(timeSeconds / 60)), type: 'quiz' });
      Store.updateChallengeProgress(1);
      showFelicitations(Store.XP.QUIZ, `Quiz: ${score}/${quizQuestions.length}`);
      setQuizDone(true);
      setPlayingQuizId(null);
      load();
    } else {
      setQuizIndex(quizIndex + 1);
    }
  };

  const exportPDF = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${course.name}</title><style>body{font-family:system-ui;max-width:700px;margin:40px auto;padding:20px;color:#333}h1{color:#003f98}h2{border-bottom:2px solid #003f98;padding-bottom:4px;margin-top:24px}ul{padding-left:20px}li{margin:4px 0}.meta{color:#666;font-size:12px}</style></head><body>
    <h1>${course.name}</h1><p class="meta">${course.category} · ${course.progress}% ${lang === 'fr' ? 'complété' : 'complete'}</p>
    <h2>${lang === 'fr' ? 'Description' : 'Description'}</h2><p>${course.description}</p>
    <h2>Documents (${documents.length})</h2><ul>${documents.map(d => `<li>${d.title} — ${d.date}</li>`).join('')}</ul>
    <h2>${lang === 'fr' ? 'Ressources' : 'Resources'} (${resources.length})</h2><ul>${resources.map(r => `<li>[${r.type}] ${r.title}${r.description ? ' — ' + r.description : ''}</li>`).join('')}</ul>
    <h2>${lang === 'fr' ? 'Échéances' : 'Deadlines'}</h2><ul>${deadlines.filter(d => !d.done).map(d => `<li>${d.title} — ${d.dueDate}</li>`).join('')}</ul>
    <p class="meta">${lang === 'fr' ? 'Généré le' : 'Generated on'} ${new Date().toLocaleDateString()}</p>
    </body></html>`;
    w.document.write(html);
    w.document.close();
    w.print();
  };

  const deleteResource = (resId: string) => {
    Store.deleteResource(resId);
    load();
  };

  const deleteDeck = (deckId: string) => {
    Store.deleteDeck(deckId);
    load();
  };

  const resByType = (type: string) => resources.filter(r => r.type === type);
  const upcomingDeadlines = deadlines.filter(d => !d.done).sort((a, b) =>
    new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
  );

  const tabs: { key: Tab; label: string; icon: string; count?: number }[] = [
    { key: 'overview', label: dict.courseDetail.overview, icon: 'info' },
    { key: 'documents', label: dict.courseDetail.tabDocuments, icon: 'folder', count: documents.length + resByType('pdf').length },
    { key: 'notes', label: dict.courseDetail.tabNotes, icon: 'description', count: resByType('notes').length },
    { key: 'videos', label: dict.courseDetail.tabVideos, icon: 'play_circle', count: resByType('video').length },
    { key: 'quizzes', label: dict.courseDetail.tabQuizzes, icon: 'quiz', count: resByType('quiz').length + quizHistory.length },
    { key: 'flashcards', label: dict.courseDetail.tabFlashcards, icon: 'style', count: decks.length },
  ];

  return (
    <div className="max-w-5xl mx-auto">
      {/* ═══ Header ═══ */}
      <div className="relative mb-6 sm:mb-8 overflow-hidden rounded-2xl sm:rounded-3xl bg-linear-to-br from-primary via-primary-container to-secondary shadow-lg">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full -translate-y-1/2 translate-x-1/3" />
        </div>
        <div className="relative px-4 sm:px-8 py-6 sm:py-8">
          <button onClick={() => router.push('/courses')} className="flex items-center gap-1 text-white/70 hover:text-white text-sm font-medium mb-4 transition-colors">
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            {dict.common.back}
          </button>
          <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5">
            <div className="flex items-center gap-4 sm:block">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-lg shrink-0">
                <span className="material-symbols-outlined text-white text-2xl sm:text-3xl">{course.icon}</span>
              </div>
              <div className="sm:hidden flex-1 min-w-0">
                <span className="inline-block px-2 py-0.5 bg-white/15 rounded-full text-white text-[10px] font-bold uppercase tracking-wider mb-1">
                  {course.category}
                </span>
                <h1 className="text-xl font-extrabold text-white tracking-tight truncate">{course.name}</h1>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <span className="hidden sm:inline-block px-2 py-0.5 bg-white/15 rounded-full text-white text-[10px] font-bold uppercase tracking-wider mb-1">
                {course.category}
              </span>
              <h1 className="hidden sm:block text-2xl md:text-3xl font-extrabold text-white tracking-tight">{course.name}</h1>
              <div className="mt-2 sm:mt-3 flex items-center gap-3">
                <div className="flex-1 h-2.5 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full transition-all duration-700" style={{ width: `${course.progress}%` }} />
                </div>
                <span className="text-white font-bold text-sm">{course.progress}%</span>
              </div>
              <p className="text-white/60 text-xs mt-1">
                {t(dict.courses.modulesLabel, { done: course.completedModules, total: course.totalModules })}
              </p>
            </div>
            <button onClick={completeModule} disabled={course.progress >= 100} className="w-full sm:w-auto px-5 py-2.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white rounded-xl font-semibold text-sm transition-all active:scale-95 disabled:opacity-40">
              <span className="material-symbols-outlined text-sm mr-1 align-middle">check</span>
              {dict.common.completeModule}
            </button>
          </div>
        </div>
      </div>

      {/* ═══ Tabs ═══ */}
      <div className="flex gap-1 mb-6 overflow-x-auto pb-1 -mx-1 px-1">
        {tabs.map(tb => (
          <button
            key={tb.key}
            onClick={() => setTab(tb.key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
              tab === tb.key
                ? 'bg-primary-container/40 text-primary'
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-lg">{tb.icon}</span>
            <span className="hidden sm:inline">{tb.label}</span>
            {tb.count !== undefined && tb.count > 0 && (
              <span className="px-1.5 py-0.5 bg-primary/10 text-primary text-[10px] font-bold rounded-full">{tb.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* ═══ Action Bar ═══ */}
      <div className="flex gap-2 sm:gap-3 mb-6 flex-wrap">
        <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-primary text-on-primary rounded-xl text-sm font-semibold hover:opacity-90 active:scale-95 transition-all">
          <span className="material-symbols-outlined text-base">add</span>
          <span className="hidden sm:inline">{dict.courseDetail.addMaterial}</span>
        </button>
        {tab === 'flashcards' && (
          <button onClick={() => setShowGenModal(true)} className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-secondary-container text-on-secondary-container rounded-xl text-sm font-semibold hover:opacity-90 active:scale-95 transition-all">
            <span className="material-symbols-outlined text-base">auto_awesome</span>
            <span className="hidden sm:inline">{dict.courseDetail.generateFlashcards}</span>
          </button>
        )}
        {tab === 'quizzes' && (
          <button onClick={startQuiz} disabled={quizGenerating} className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-semibold hover:opacity-90 active:scale-95 transition-all disabled:opacity-50">
            <span className={`material-symbols-outlined text-base ${quizGenerating ? 'animate-spin' : ''}`}>{quizGenerating ? 'progress_activity' : 'quiz'}</span>
            <span className="hidden sm:inline">{quizGenerating ? dict.quiz.generating : dict.quiz.generateQuiz}</span>
          </button>
        )}
        <button onClick={exportPDF} className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-surface-container-high text-on-surface rounded-xl text-sm font-semibold hover:bg-surface-container-highest active:scale-95 transition-all">
          <span className="material-symbols-outlined text-base">picture_as_pdf</span>
          <span className="hidden sm:inline">{dict.pdfExport.exportPdf}</span>
        </button>
        <button onClick={() => router.push('/settings#omnivox')} className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-surface-container-high text-on-surface rounded-xl text-sm font-semibold hover:bg-surface-container-highest active:scale-95 transition-all">
          <span className="material-symbols-outlined text-base">sync</span>
          <span className="hidden sm:inline">{dict.courseDetail.resyncOmnivox}</span>
        </button>
      </div>

      {/* ═══ Quiz Modal ═══ */}
      {showQuiz && quizQuestions.length > 0 && (
        <Modal open={showQuiz} onClose={() => setShowQuiz(false)} title={quizDone ? dict.quiz.results : t(dict.quiz.questionOf, { current: quizIndex + 1, total: quizQuestions.length })}>
          {!quizDone ? (
            <div className="space-y-4">
              <p className="font-semibold text-on-surface">{quizQuestions[quizIndex].question}</p>
              <div className="space-y-2">
                {quizQuestions[quizIndex].options.map((opt, i) => (
                  <button key={i} onClick={() => answerQuiz(i)} className="w-full text-left p-3 bg-surface-container-low rounded-xl hover:bg-surface-container-high transition-colors font-medium text-sm">
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-center py-4">
                <p className="text-4xl font-extrabold text-primary">{t(dict.quiz.score, { score: quizAnswers.reduce((s, a, i) => s + (a === quizQuestions[i].correctIndex ? 1 : 0), 0), total: quizQuestions.length })}</p>
                <p className="text-sm text-on-surface-variant mt-1">+{Store.XP.QUIZ} XP</p>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {quizQuestions.map((q, i) => {
                  const correct = quizAnswers[i] === q.correctIndex;
                  return (
                    <div key={i} className={`p-3 rounded-xl text-sm ${correct ? 'bg-green-50' : 'bg-red-50'}`}>
                      <p className="font-medium">{q.question}</p>
                      <p className={correct ? 'text-green-700' : 'text-red-700'}>{correct ? dict.quiz.correct : `${dict.quiz.incorrect} — ${q.options[q.correctIndex]}`}</p>
                    </div>
                  );
                })}
              </div>
              <button onClick={() => setShowQuiz(false)} className="w-full py-3 bg-primary text-on-primary rounded-xl font-semibold active:scale-95">{dict.common.done}</button>
            </div>
          )}
        </Modal>
      )}

      {/* ═══ Tab Content ═══ */}
      <div className="space-y-4">

        {/* Overview */}
        {tab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Description */}
            <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/30">
              <h3 className="font-bold text-on-surface mb-2 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-lg">info</span>
                {dict.courseDetail.description}
              </h3>
              <p className="text-sm text-on-surface-variant leading-relaxed">{course.description}</p>
              {course.nextTopic && (
                <div className="mt-4 p-3 bg-primary/5 rounded-xl">
                  <p className="text-xs text-on-surface-variant">{t(dict.courses.nextLabel, { topic: course.nextTopic })}</p>
                </div>
              )}
            </div>
            {/* Deadlines */}
            <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/30">
              <h3 className="font-bold text-on-surface mb-3 flex items-center gap-2">
                <span className="material-symbols-outlined text-error text-lg">event</span>
                {dict.dashboard.upcomingDeadlines}
              </h3>
              {upcomingDeadlines.length === 0 ? (
                <p className="text-sm text-on-surface-variant">{dict.dashboard.noDeadlines}</p>
              ) : (
                <div className="space-y-2">
                  {upcomingDeadlines.map(d => {
                    const days = Math.ceil((new Date(d.dueDate).getTime() - Date.now()) / 86400000);
                    const red = days <= 5;
                    const yellow = days > 5 && days <= 10;
                    return (
                      <div key={d.id} className={`flex items-center gap-3 p-3 rounded-xl ${red ? 'bg-error-container/10' : yellow ? 'bg-amber-50' : 'bg-surface-container-low'}`}>
                        <span className={`material-symbols-outlined text-lg ${red ? 'text-error' : yellow ? 'text-amber-600' : 'text-primary'}`}>schedule</span>
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-on-surface">{d.title}</p>
                          <p className={`text-xs ${red ? 'text-error' : yellow ? 'text-amber-600' : 'text-on-surface-variant'}`}>
                            {days <= 0 ? dict.dashboard.overdue : days === 1 ? t(dict.dashboard.dueIn, { days }) : t(dict.dashboard.dueInPlural, { days })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            {/* Quick stats */}
            <div className="col-span-1 md:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { icon: 'folder', label: dict.courseDetail.tabDocuments, val: documents.length + resByType('pdf').length },
                { icon: 'description', label: dict.courseDetail.tabNotes, val: resByType('notes').length },
                { icon: 'play_circle', label: dict.courseDetail.tabVideos, val: resByType('video').length },
                { icon: 'style', label: dict.courseDetail.tabFlashcards, val: decks.length },
              ].map(s => (
                <div key={s.label} className="bg-surface-container-lowest rounded-2xl p-4 shadow-sm border border-outline-variant/30 text-center">
                  <span className="material-symbols-outlined text-primary text-2xl">{s.icon}</span>
                  <p className="text-2xl font-bold text-on-surface mt-1">{s.val}</p>
                  <p className="text-xs text-on-surface-variant">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Documents */}
        {tab === 'documents' && (
          <div className="space-y-3">
            {documents.length === 0 && resByType('pdf').length === 0 && (
              <EmptyState icon="folder_off" text={dict.courseDetail.noDocuments} />
            )}
            {documents.map(d => (
              <a key={d.id} href={d.localUrl ?? d.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/30 hover:shadow-md transition-all cursor-pointer group">
                <div className="w-11 h-11 rounded-xl bg-red-100 flex items-center justify-center">
                  <span className="material-symbols-outlined text-red-600 text-xl">picture_as_pdf</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-on-surface text-sm truncate group-hover:text-primary transition-colors">{d.title}</p>
                  <p className="text-xs text-on-surface-variant truncate">{d.date} · {d.fileSize}</p>
                </div>
                {d.type === 'travaux' && (
                  <span className="px-2 py-1 bg-surface-container-high text-on-surface-variant text-[10px] font-bold uppercase rounded-full">Travaux</span>
                )}
                <span className="material-symbols-outlined text-on-surface-variant text-sm opacity-0 group-hover:opacity-100 transition-opacity">open_in_new</span>
              </a>
            ))}
            {resByType('pdf').map(r => (
              <ResourceRow key={r.id} icon={r.icon} iconBg={r.iconBg} iconColor={r.iconColor} title={r.title} subtitle={r.description} onDelete={() => deleteResource(r.id)} />
            ))}
          </div>
        )}

        {/* Notes */}
        {tab === 'notes' && (
          <div className="space-y-3">
            {resByType('notes').length === 0 && <EmptyState icon="note_stack" text={dict.courseDetail.noNotes} />}
            {resByType('notes').map(r => (
              <ResourceRow key={r.id} icon={r.icon} iconBg={r.iconBg} iconColor={r.iconColor} title={r.title} subtitle={r.description} onDelete={() => deleteResource(r.id)} />
            ))}
          </div>
        )}

        {/* Videos */}
        {tab === 'videos' && (
          <div className="space-y-3">
            {resByType('video').length === 0 && <EmptyState icon="videocam_off" text={dict.courseDetail.noVideos} />}
            {resByType('video').map(r => (
              <ResourceRow key={r.id} icon={r.icon} iconBg={r.iconBg} iconColor={r.iconColor} title={r.title} subtitle={r.duration || r.description} onDelete={() => deleteResource(r.id)} />
            ))}
          </div>
        )}

        {/* Quizzes */}
        {tab === 'quizzes' && (
          <div className="space-y-3">
            {resByType('quiz').length === 0 && quizHistory.length === 0 && <EmptyState icon="quiz" text={dict.courseDetail.noQuizzes} />}
            {resByType('quiz').map(r => (
              <ResourceRow key={r.id} icon={r.icon} iconBg={r.iconBg} iconColor={r.iconColor} title={r.title} subtitle={r.questions ? `${r.questions} questions` : r.description} onDelete={() => deleteResource(r.id)} />
            ))}
            {quizHistory.length > 0 && (
              <>
                <h3 className="font-bold text-on-surface text-sm pt-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-lg">history</span>
                  {dict.quiz.history}
                </h3>
                {quizHistory.slice().reverse().map(q => {
                  const notPlayed = q.completedAt === 0;
                  return (
                    <div key={q.id} className="flex items-center gap-4 p-4 bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/30 group">
                      <div className={`w-11 h-11 rounded-xl ${notPlayed ? 'bg-amber-100' : 'bg-green-100'} flex items-center justify-center`}>
                        <span className={`material-symbols-outlined ${notPlayed ? 'text-amber-600' : 'text-green-600'} text-xl`}>{notPlayed ? 'pending' : 'quiz'}</span>
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-on-surface text-sm">
                          {notPlayed
                            ? `${q.totalQuestions} questions — ${lang === 'fr' ? 'pas encore joué' : 'not played yet'}`
                            : `${q.score}/${q.totalQuestions} ${lang === 'fr' ? 'correct' : 'correct'}`}
                        </p>
                        {!notPlayed && <p className="text-xs text-on-surface-variant">{new Date(q.completedAt).toLocaleDateString()} · {q.timeSeconds}s</p>}
                      </div>
                      <button onClick={() => setEditingQuizId(q.id)} className="px-3 py-1.5 bg-surface-container-high text-on-surface rounded-lg text-xs font-semibold hover:bg-surface-container-highest active:scale-95">
                        <span className="material-symbols-outlined text-sm mr-1 align-middle">edit</span>
                        {lang === 'fr' ? 'Modifier' : 'Edit'}
                      </button>
                      <button onClick={() => {
                        setQuizQuestions(q.questions);
                        setQuizIndex(0); setQuizAnswers([]); setQuizDone(false);
                        setQuizStartTime(Date.now());
                        setPlayingQuizId(q.id);
                        setShowQuiz(true);
                      }} className="px-3 py-1.5 bg-primary text-on-primary rounded-lg text-xs font-semibold hover:opacity-90 active:scale-95">
                        <span className="material-symbols-outlined text-sm mr-1 align-middle">{notPlayed ? 'play_arrow' : 'replay'}</span>
                        {notPlayed ? (lang === 'fr' ? 'Jouer' : 'Play') : (lang === 'fr' ? 'Rejouer' : 'Replay')}
                      </button>
                      <button onClick={() => { Store.deleteQuizAttempt(q.id); load(); }} className="opacity-0 group-hover:opacity-100 p-1 transition-opacity">
                        <span className="material-symbols-outlined text-error text-sm">close</span>
                      </button>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}

        {/* Flashcards */}
        {tab === 'flashcards' && (
          <div className="space-y-3">
            {/* Create deck button */}
            <button onClick={() => {
              const newDeck = Store.addDeck({ name: `${course.name} — ${lang === 'fr' ? 'Fiches' : 'Cards'} ${decks.length + 1}`, courseId: course.id, cards: [] });
              load();
              setEditingDeckId(newDeck.id);
            }} className="w-full flex items-center justify-center gap-2 p-4 border-2 border-dashed border-outline-variant/50 rounded-2xl text-on-surface-variant hover:border-primary hover:text-primary transition-colors">
              <span className="material-symbols-outlined text-lg">add</span>
              <span className="font-semibold text-sm">{lang === 'fr' ? 'Créer un jeu de fiches' : 'Create a deck'}</span>
            </button>
            {decks.length === 0 && <EmptyState icon="style" text={dict.courseDetail.noFlashcards} />}
            {decks.map(dk => (
              <div key={dk.id} className="flex items-center gap-4 p-4 bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/30 hover:shadow-md transition-all group">
                <div className="w-11 h-11 rounded-xl bg-amber-100 flex items-center justify-center">
                  <span className="material-symbols-outlined text-amber-600 text-xl">style</span>
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-on-surface text-sm">{dk.name}</p>
                  <p className="text-xs text-on-surface-variant">{dk.cards.length} {lang === 'fr' ? 'fiches' : 'cards'}</p>
                </div>
                <button onClick={() => setEditingDeckId(dk.id)} className="px-3 py-1.5 bg-surface-container-high text-on-surface rounded-lg text-xs font-semibold hover:bg-surface-container-highest active:scale-95">
                  <span className="material-symbols-outlined text-sm mr-1 align-middle">edit</span>
                  {lang === 'fr' ? 'Modifier' : 'Edit'}
                </button>
                <button onClick={() => router.push(`/game?deckId=${dk.id}`)} className="px-3 py-1.5 bg-primary text-on-primary rounded-lg text-xs font-semibold hover:opacity-90 active:scale-95">
                  <span className="material-symbols-outlined text-sm mr-1 align-middle">play_arrow</span>
                  {lang === 'fr' ? 'Jouer' : 'Play'}
                </button>
                <button onClick={() => deleteDeck(dk.id)} className="opacity-0 group-hover:opacity-100 p-1 transition-opacity">
                  <span className="material-symbols-outlined text-error text-sm">close</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Deck Editor */}
        {editingDeckId && (
          <DeckEditor deckId={editingDeckId} open={!!editingDeckId} onClose={() => { setEditingDeckId(null); load(); }} />
        )}

        {/* Quiz Editor */}
        {editingQuizId && (
          <QuizEditor quizId={editingQuizId} open={!!editingQuizId} onClose={() => { setEditingQuizId(null); load(); }} />
        )}
      </div>

      {/* ═══ Add Material Modal ═══ */}
      <Modal open={showAddModal} onClose={() => { setShowAddModal(false); setAddFileName(''); }} title={dict.courseDetail.addMaterial}>
        <form onSubmit={handleAddResource}>
          <div className="space-y-4">
            {/* Type selector */}
            <div>
              <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.courseDetail.addType}</label>
              <div className="grid grid-cols-5 gap-2 mt-2">
                {[
                  { val: 'notes', icon: 'description', label: dict.courseDetail.tabNotes },
                  { val: 'pdf', icon: 'picture_as_pdf', label: 'PDF' },
                  { val: 'video', icon: 'play_circle', label: dict.courseDetail.tabVideos },
                  { val: 'quiz', icon: 'quiz', label: dict.courseDetail.tabQuizzes },
                  { val: 'flashcards', icon: 'style', label: dict.courseDetail.tabFlashcards },
                ].map(t => (
                  <button type="button" key={t.val} onClick={() => { setAddType(t.val); setAddFileName(''); }}
                    className={`flex flex-col items-center gap-1 p-3 rounded-xl text-xs font-semibold transition-all border-2 ${addType === t.val ? 'border-primary bg-primary-container/30 text-primary' : 'border-transparent bg-surface-container-low text-on-surface-variant'}`}>
                    <span className="material-symbols-outlined text-lg">{t.icon}</span>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.courseDetail.addTitle}</label>
              <input name="title" required className="w-full bg-surface-container-low border border-outline-variant/50 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl p-3 mt-1 outline-none"
                placeholder={addType === 'flashcards' ? (lang === 'fr' ? 'Nom du jeu de fiches' : 'Deck name') : ''} />
            </div>

            {/* Dynamic fields based on type */}
            {(addType === 'notes' || addType === 'pdf' || addType === 'video') && (
              <div>
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                  {lang === 'fr' ? 'Fichier' : 'File'}
                  {addType === 'notes' && ' (.doc, .docx, .txt)'}
                  {addType === 'pdf' && ' (.pdf)'}
                  {addType === 'video' && ' (.mp4, .mov, .webm)'}
                </label>
                <div className="mt-1 relative">
                  <input
                    type="file"
                    accept={addType === 'notes' ? '.doc,.docx,.txt,.rtf,.odt' : addType === 'pdf' ? '.pdf' : '.mp4,.mov,.webm,.avi,.mkv'}
                    onChange={e => {
                      const file = e.target.files?.[0];
                      setAddFileName(file ? `${file.name} (${(file.size / 1024).toFixed(0)} KB)` : '');
                    }}
                    className="w-full bg-surface-container-low border border-outline-variant/50 rounded-xl p-3 outline-none text-sm file:mr-3 file:px-3 file:py-1 file:rounded-lg file:border-0 file:bg-primary file:text-on-primary file:font-semibold file:text-xs file:cursor-pointer"
                  />
                </div>
                {addFileName && <p className="text-xs text-primary mt-1 font-medium">{addFileName}</p>}
              </div>
            )}

            {addType === 'quiz' && (
              <div>
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                  {lang === 'fr' ? 'Type de quiz' : 'Quiz Type'}
                </label>
                <select name="quizType" className="w-full bg-surface-container-low border border-outline-variant/50 rounded-xl p-3 mt-1 outline-none">
                  <option value="mcq">{lang === 'fr' ? 'Choix multiples (QCM)' : 'Multiple Choice (MCQ)'}</option>
                  <option value="truefalse">{lang === 'fr' ? 'Vrai ou Faux' : 'True or False'}</option>
                  <option value="mixed">{lang === 'fr' ? 'Mixte (QCM + Vrai/Faux)' : 'Mixed (MCQ + True/False)'}</option>
                  <option value="short">{lang === 'fr' ? 'Réponse courte' : 'Short Answer'}</option>
                </select>
              </div>
            )}

            {addType === 'flashcards' && (
              <p className="text-sm text-on-surface-variant bg-surface-container-low p-3 rounded-xl">
                <span className="material-symbols-outlined text-primary text-sm align-middle mr-1">info</span>
                {lang === 'fr' ? 'Un jeu de fiches sera créé. Vous pourrez ajouter les cartes après.' : 'A deck will be created. You can add cards after.'}
              </p>
            )}
          </div>
          <div className="flex gap-3 mt-6">
            <button type="button" onClick={() => { setShowAddModal(false); setAddFileName(''); }} className="flex-1 py-3 bg-surface-container-high text-on-surface rounded-xl font-semibold">{dict.common.cancel}</button>
            <button type="submit" className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-semibold active:scale-95">{dict.common.add}</button>
          </div>
        </form>
      </Modal>

      {/* ═══ AI Flashcard Generator Modal ═══ */}
      <Modal open={showGenModal} onClose={() => { setShowGenModal(false); setGenResult(null); }} title={dict.courseDetail.generateFlashcards}>
        <div className="space-y-5">
          {!genResult ? (
            <>
              <p className="text-sm text-on-surface-variant">
                {lang === 'fr'
                  ? `L'IA va générer des fiches d'étude basées sur le contenu de "${course.name}".`
                  : `AI will generate study flashcards based on "${course.name}" content.`}
              </p>
              <div>
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{dict.courseDetail.howMany}</label>
                <div className="flex gap-2 mt-2">
                  {[10, 20, 30, 40, 50].map(n => (
                    <button key={n} onClick={() => setGenCount(n)} className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${genCount === n ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest'}`}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={handleGenerate} disabled={generating} className="w-full py-3 bg-primary text-on-primary rounded-xl font-semibold active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2">
                <span className={`material-symbols-outlined text-base ${generating ? 'animate-spin' : ''}`}>{generating ? 'progress_activity' : 'auto_awesome'}</span>
                {generating ? dict.courseDetail.generating : dict.courseDetail.generateFlashcards}
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 p-3 bg-green-50 rounded-xl">
                <span className="material-symbols-outlined text-green-600">check_circle</span>
                <p className="text-sm text-green-800 font-medium">{t(dict.courseDetail.generatedCards, { count: genResult.length })}</p>
              </div>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {genResult.map((c, i) => (
                  <div key={i} className="p-3 bg-surface-container-low rounded-xl text-sm">
                    <p className="font-semibold text-on-surface">Q: {c.front}</p>
                    <p className="text-on-surface-variant mt-1">A: {c.back}</p>
                  </div>
                ))}
              </div>
              <button onClick={saveGeneratedDeck} className="w-full py-3 bg-primary text-on-primary rounded-xl font-semibold active:scale-95 flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-base">save</span>
                {dict.courseDetail.saveAsDeck}
              </button>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}

/* ─── Reusable Components ─── */

function EmptyState({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <span className="material-symbols-outlined text-5xl text-outline mb-3">{icon}</span>
      <p className="text-sm text-on-surface-variant">{text}</p>
    </div>
  );
}

function ResourceRow({ icon, iconBg, iconColor, title, subtitle, tag, onDelete }: {
  icon: string; iconBg: string; iconColor: string; title: string; subtitle?: string; tag?: string; onDelete?: () => void;
}) {
  return (
    <div className="flex items-center gap-4 p-4 bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/30 hover:shadow-md transition-all group">
      <div className={`w-11 h-11 rounded-xl ${iconBg} flex items-center justify-center`}>
        <span className={`material-symbols-outlined ${iconColor} text-xl`}>{icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-on-surface text-sm truncate">{title}</p>
        {subtitle && <p className="text-xs text-on-surface-variant truncate">{subtitle}</p>}
      </div>
      {tag && (
        <span className="px-2 py-1 bg-surface-container-high text-on-surface-variant text-[10px] font-bold uppercase rounded-full">{tag}</span>
      )}
      {onDelete && (
        <button onClick={onDelete} className="opacity-0 group-hover:opacity-100 p-1 transition-opacity">
          <span className="material-symbols-outlined text-error text-sm">close</span>
        </button>
      )}
    </div>
  );
}
