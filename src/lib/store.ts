'use client';

// ═══════════════════ Types ═══════════════════

export interface Course {
  id: string;
  name: string;
  category: string;
  description: string;
  nextTopic: string;
  progress: number;
  totalModules: number;
  completedModules: number;
  icon: string;
  color: string;
  iconColor: string;
  badgeColor: string;
  courseCode?: string;
}

export interface ScheduleEvent {
  id: string;
  title: string;
  day: number;
  startHour: number;
  duration: number;
  color: string;
}

export interface Deadline {
  id: string;
  title: string;
  dueDate: string;
  course: string;
  done: boolean;
}

export interface OmnivoxDocument {
  id: string;
  courseCode: string;
  courseName: string;
  section: string;
  title: string;
  url: string;
  localUrl?: string;
  date: string;
  fileSize: string;
  type: 'document' | 'travaux';
}

export interface Resource {
  id: string;
  title: string;
  type: string;
  category: string;
  courseId?: string;
  description?: string;
  duration?: string;
  size?: string;
  views?: number;
  likes?: number;
  questions?: number;
  cards?: number;
  authors?: number;
  progress?: number;
  icon: string;
  iconBg: string;
  iconColor: string;
  addedAt?: string;
}

export interface Settings {
  userName: string;
  userEmail: string;
  password: string;
  matricule: string;
  studyGoal: number;
  learningStyle: string;
  emailNotif: boolean;
  pushNotif: boolean;
  smsNotif: boolean;
  twoFactor: boolean;
  language: 'en' | 'fr';
  avatar: string;
  teacherMode: boolean;
  darkMode: boolean;
  seasonTheme: 'default' | 'summer' | 'spring' | 'autumn' | 'winter';
  colorTheme: 'default' | 'nature' | 'calm' | 'creativity' | 'energy' | 'minimalist' | 'romantic';
  sessionEndDate: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

// ═══════════════════ New Types ═══════════════════

export interface Diagnostics {
  adhd: boolean;
  dyslexia: boolean;
  colorBlindness: 'none' | 'deuteranopia' | 'protanopia' | 'tritanopia';
  anxiety: boolean;
  procrastinator: boolean;
}

export type CompanionType = 'cat' | 'plant' | 'dog';

export interface Companion {
  type: CompanionType;
  skinId: string | null;
}

export interface Achievement {
  id: string;
  type: 'module_complete' | 'dictation_done' | 'assignment_ontime';
  courseId: string;
  courseName: string;
  earnedAt: number;
  medalIcon: string;
}

export interface DictationRecord {
  id: string;
  courseId: string;
  summary: string;
  accuracy: number;
  wpm: number;
  completedAt: number;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
}

export interface FlashcardDeck {
  id: string;
  name: string;
  courseId: string;
  cards: Flashcard[];
  createdAt: number;
}

export interface DailyGoal {
  date: string;
  minutesStudied: number;
  goalMetAt: number | null;
}

export interface UserProgress {
  xp: number;
  streak: number;
  lastStudiedDate: string;
  loginDates: string[];
}

export interface PomodoroSession {
  id: string;
  courseId: string | null;
  startedAt: number;
  duration: number;
  type: 'work' | 'break' | 'longBreak';
  completed: boolean;
}

export interface QuizQuestion {
  id: string;
  question: string;
  type: 'mcq' | 'truefalse';
  options: string[];
  correctIndex: number;
}

export interface QuizAttempt {
  id: string;
  courseId: string;
  questions: QuizQuestion[];
  answers: number[];
  score: number;
  totalQuestions: number;
  completedAt: number;
  timeSeconds: number;
}

export interface StudySession {
  date: string;
  courseId: string | null;
  minutes: number;
  type: 'pomodoro' | 'general' | 'quiz' | 'flashcard';
}

export interface DailyChallenge {
  date: string;
  description: string;
  descriptionFr: string;
  type: 'flashcard' | 'study' | 'review' | 'quiz';
  targetCourseId: string | null;
  targetValue: number;
  currentValue: number;
  completed: boolean;
  xpAwarded: boolean;
}

export interface StreakBadge {
  id: string;
  milestone: number;
  name: string;
  nameFr: string;
  icon: string;
  unlockedAt: number | null;
}

export interface CardReviewData {
  cardId: string;
  deckId: string;
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReviewDate: string;
  lastRating: 'easy' | 'medium' | 'hard' | null;
  totalReviews: number;
}

export interface PersonalRecords {
  bestStreak: number;
  mostXPInOneDay: { date: string; amount: number };
  fastestQuiz: { courseId: string; score: number; timeSeconds: number } | null;
  totalFlashcardsReviewed: number;
}

export interface Friend {
  id: string;
  name: string;
  avatar: string;
  xp: number;
  streak: number;
  isMock: boolean;
}

export interface Institution {
  name: string;
  program: string;
  registeredAt: string;
}

export interface SocialEvent {
  id: string;
  title: string;
  date: string;
  description: string;
  participants: string[];
}

export interface Participation {
  eventId: string;
  joinedAt: number;
}

export interface StoreData {
  settings: Settings;
  courses: Course[];
  events: ScheduleEvent[];
  deadlines: Deadline[];
  documents: OmnivoxDocument[];
  library: Resource[];
  chatHistory: ChatMessage[];
  bookmarks: string[];
  diagnostics: Diagnostics;
  companion: Companion;
  achievements: Achievement[];
  dictations: DictationRecord[];
  decks: FlashcardDeck[];
  dailyGoal: DailyGoal;
  userProgress: UserProgress;
  pomodoroSessions: PomodoroSession[];
  quizAttempts: QuizAttempt[];
  studySessions: StudySession[];
  dailyChallenge: DailyChallenge | null;
  streakBadges: StreakBadge[];
  cardReviews: CardReviewData[];
  personalRecords: PersonalRecords;
  friends: Friend[];
  institution: Institution | null;
  socialEvents: SocialEvent[];
  participations: Participation[];
  updatedAt: number;
}

// ═══════════════════ Store ═══════════════════

const STORE_KEY = 'edustream_data';
const ONBOARDED_KEY = 'edustream_onboarded';

function getDefaults(): StoreData {
  return {
    settings: {
      userName: '',
      userEmail: '',
      password: '',
      matricule: '',
      studyGoal: 10,
      learningStyle: 'visual',
      emailNotif: true,
      pushNotif: true,
      smsNotif: false,
      twoFactor: false,
      language: 'en' as const,
      avatar: '',
      teacherMode: false,
      darkMode: false,
      seasonTheme: 'default' as const,
      colorTheme: 'default',
      sessionEndDate: '',
    },
    courses: [],
    events: [],
    deadlines: [],
    documents: [],
    library: [],
    chatHistory: [],
    bookmarks: [],
    diagnostics: { adhd: false, dyslexia: false, colorBlindness: 'none', anxiety: false, procrastinator: false },
    companion: { type: 'cat', skinId: null },
    achievements: [],
    dictations: [],
    decks: [],
    dailyGoal: { date: '', minutesStudied: 0, goalMetAt: null },
    userProgress: { xp: 0, streak: 0, lastStudiedDate: '', loginDates: [] },
    pomodoroSessions: [],
    quizAttempts: [],
    studySessions: [],
    dailyChallenge: null,
    streakBadges: [
      { id: 'badge_3', milestone: 3, name: 'Beginner', nameFr: 'Débutant', icon: 'local_fire_department', unlockedAt: null },
      { id: 'badge_7', milestone: 7, name: 'Consistent', nameFr: 'Régulier', icon: 'trending_up', unlockedAt: null },
      { id: 'badge_14', milestone: 14, name: 'Dedicated', nameFr: 'Dévoué', icon: 'military_tech', unlockedAt: null },
      { id: 'badge_30', milestone: 30, name: 'Scholar', nameFr: 'Érudit', icon: 'school', unlockedAt: null },
      { id: 'badge_60', milestone: 60, name: 'Expert', nameFr: 'Expert', icon: 'workspace_premium', unlockedAt: null },
      { id: 'badge_100', milestone: 100, name: 'Legend', nameFr: 'Légende', icon: 'emoji_events', unlockedAt: null },
    ],
    cardReviews: [],
    personalRecords: { bestStreak: 0, mostXPInOneDay: { date: '', amount: 0 }, fastestQuiz: null, totalFlashcardsReviewed: 0 },
    friends: [],
    institution: null,
    socialEvents: [],
    participations: [],
    updatedAt: 0,
  };
}

export const Store = {
  getAll(): StoreData {
    if (typeof window === 'undefined') return getDefaults();
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoreData> & { settings?: Partial<Settings>; courses?: Course[] };
      const defaults = getDefaults();
      const merged: StoreData = { ...defaults, ...parsed } as StoreData;
      merged.settings = { ...defaults.settings, ...(parsed.settings ?? {}) };
      if (!merged.courses) merged.courses = [];
      if (!merged.deadlines) merged.deadlines = [];
      if (merged.userProgress.loginDates.length > 30) merged.userProgress.loginDates = merged.userProgress.loginDates.slice(-30);
      if (merged.dictations.length > 20) merged.dictations = merged.dictations.slice(-20);
      // Save locally only — no cloud sync (avoids infinite loop)
      localStorage.setItem(STORE_KEY, JSON.stringify(merged));
      return merged;
    }
    const defaults = getDefaults();
    localStorage.setItem(STORE_KEY, JSON.stringify(defaults));
    return defaults;
  },

  saveAll(data: StoreData) {
    if (typeof window === 'undefined') return;
    data.updatedAt = Date.now();
    // localStorage is just a cache — DB is the source of truth
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
    this._queueSync();
  },

  // ═══════════════════ Cloud Sync (DB = source of truth) ═══════════════════
  _syncTimer: null as ReturnType<typeof setTimeout> | null,
  _syncPaused: false,
  _syncing: false,
  _pendingSync: false,

  pauseSync() { this._syncPaused = true; if (this._syncTimer) clearTimeout(this._syncTimer); },
  resumeSync() { this._syncPaused = false; },

  _queueSync() {
    if (typeof window === 'undefined' || this._syncPaused) return;
    if (this._syncTimer) clearTimeout(this._syncTimer);
    // Sync immediately, not debounced — DB is the source of truth
    this._syncTimer = setTimeout(() => this._doSync(), 100);
  },

  async _doSync() {
    if (this._syncing) { this._pendingSync = true; return; }
    this._syncing = true;
    this._pendingSync = false;
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem(STORE_KEY) : null;
      if (!raw) { this._syncing = false; return; }
      const data = JSON.parse(raw) as StoreData;
      const userId = data.settings?.matricule || data.settings?.userEmail || '';
      const password = data.settings?.password || '';
      if (!userId || !password) { this._syncing = false; return; }
      const res = await fetch('/api/db/sync', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matricule: userId, password, data, updatedAt: data.updatedAt }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        console.warn('[sync] Sync failed:', res.status, err);
      }
    } catch (err) { console.warn('[sync] Sync error:', err); }
    this._syncing = false;
    // If another sync was requested while we were syncing, do it now
    if (this._pendingSync) this._doSync();
  },

  async loadFromCloud(): Promise<StoreData | null> {
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem(STORE_KEY) : null;
      const local = raw ? JSON.parse(raw) as StoreData : null;
      const userId = local?.settings?.matricule || local?.settings?.userEmail || '';
      const password = local?.settings?.password || '';
      if (!userId || !password) return null;
      const res = await fetch(`/api/db/sync?matricule=${encodeURIComponent(userId)}&password=${encodeURIComponent(password)}`);
      if (!res.ok) return null;
      const { data, updatedAt } = await res.json();
      if (data) {
        // DB is source of truth — always use cloud data, keep password from local
        const merged = { ...data, chatHistory: local?.chatHistory || [], updatedAt };
        merged.settings = { ...data.settings, password };
        localStorage.setItem(STORE_KEY, JSON.stringify(merged));
        return merged;
      }
      return local;
    } catch { return null; }
  },

  flushSync() {
    if (typeof window === 'undefined') return;
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw) as StoreData;
    const userId = data.settings?.matricule || data.settings?.userEmail || '';
    const password = data.settings?.password || '';
    if (!userId || !password) return;
    navigator.sendBeacon('/api/db/sync/beacon', JSON.stringify({ matricule: userId, password, data }));
  },

  get<K extends keyof StoreData>(section: K): StoreData[K] {
    return this.getAll()[section];
  },

  set<K extends keyof StoreData>(section: K, value: StoreData[K]) {
    const data = this.getAll();
    data[section] = value;
    this.saveAll(data);
  },

  reset() {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(STORE_KEY);
    localStorage.removeItem(ONBOARDED_KEY);
  },

  loadDemoData() {
    const data = this.getAll();
    const badge = 'bg-secondary-container text-on-secondary-container';
    data.courses = [
      { id: 'course_default_1', name: 'Chimie organique', category: 'SCIENCES', description: 'Étude des composés carbonés : nomenclature, stéréochimie, mécanismes réactionnels (substitution, addition, élimination) et groupes fonctionnels organiques.', nextTopic: "Réactions d'addition électrophile", progress: 25, totalModules: 12, completedModules: 3, icon: 'biotech', color: 'from-teal-100 to-cyan-200', iconColor: 'text-teal-600', badgeColor: badge },
      { id: 'course_default_2', name: 'Programmation I – C++', category: 'COMPUTER_SCIENCE', description: 'Introduction à la programmation structurée en C++ : variables, types de données, structures de contrôle, fonctions, tableaux et pointeurs.', nextTopic: 'Pointeurs et gestion de la mémoire', progress: 40, totalModules: 10, completedModules: 4, icon: 'code', color: 'from-violet-100 to-purple-200', iconColor: 'text-violet-600', badgeColor: badge },
      { id: 'course_default_3', name: 'Intégration Web', category: 'COMPUTER_SCIENCE', description: 'Développement front-end avec HTML5, CSS3 et JavaScript : mise en page responsive, Flexbox, CSS Grid, DOM, événements et APIs web.', nextTopic: 'Manipulation du DOM en JavaScript', progress: 33, totalModules: 12, completedModules: 4, icon: 'web', color: 'from-orange-100 to-amber-200', iconColor: 'text-orange-600', badgeColor: badge },
      { id: 'course_default_4', name: 'Calcul différentiel', category: 'MATHEMATICS', description: 'Limites, continuité, dérivées et applications : règles de dérivation, optimisation, théorème de la valeur moyenne et introduction aux intégrales.', nextTopic: 'Optimisation et problèmes appliqués', progress: 50, totalModules: 10, completedModules: 5, icon: 'calculate', color: 'from-blue-100 to-indigo-200', iconColor: 'text-indigo-600', badgeColor: badge },
      { id: 'course_default_5', name: 'Physique mécanique', category: 'SCIENCES', description: 'Cinématique, dynamique et énergie : lois de Newton, travail, puissance, quantité de mouvement, collisions et mouvement circulaire.', nextTopic: "Conservation de l'énergie", progress: 30, totalModules: 10, completedModules: 3, icon: 'rocket_launch', color: 'from-sky-100 to-blue-200', iconColor: 'text-sky-600', badgeColor: badge },
      { id: 'course_default_6', name: 'Littérature et imaginaire', category: 'HUMANITIES', description: 'Analyse de textes littéraires des XIXᵉ et XXᵉ siècles : roman, poésie et théâtre. Étude des courants romantique, réaliste et surréaliste.', nextTopic: 'Le mouvement réaliste – Balzac', progress: 12, totalModules: 8, completedModules: 1, icon: 'auto_stories', color: 'from-amber-100 to-orange-200', iconColor: 'text-amber-700', badgeColor: badge },
      { id: 'course_default_7', name: 'Anglais 604 – Communication', category: 'LANGUAGES', description: 'Développement des compétences en anglais écrit et oral : rédaction académique, compréhension de textes techniques, exposés oraux et débats.', nextTopic: 'Academic Essay Writing', progress: 62, totalModules: 8, completedModules: 5, icon: 'translate', color: 'from-pink-100 to-rose-200', iconColor: 'text-pink-600', badgeColor: badge },
      { id: 'course_default_8', name: 'Algèbre linéaire et géométrie vectorielle', category: 'MATHEMATICS', description: "Vecteurs, matrices, déterminants, systèmes d'équations linéaires, espaces vectoriels et transformations linéaires avec applications géométriques.", nextTopic: 'Déterminants et inversion de matrices', progress: 20, totalModules: 10, completedModules: 2, icon: 'grid_on', color: 'from-indigo-100 to-blue-200', iconColor: 'text-indigo-700', badgeColor: badge },
    ];
    data.deadlines = [
      { id: 'dl_default_1', title: 'Examen intra – Chimie organique', dueDate: '2026-03-28', course: 'Chimie organique', done: false },
      { id: 'dl_default_2', title: 'TP2 – Programmation I', dueDate: '2026-03-25', course: 'Programmation I – C++', done: false },
      { id: 'dl_default_3', title: 'Maquette responsive – Intégration Web', dueDate: '2026-04-04', course: 'Intégration Web', done: false },
      { id: 'dl_default_4', title: 'Examen final – Calcul différentiel', dueDate: '2026-04-22', course: 'Calcul différentiel', done: false },
    ];
    this.saveAll(data);
  },

  isOnboarded(): boolean {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(ONBOARDED_KEY) === 'true';
  },

  setOnboarded() {
    if (typeof window === 'undefined') return;
    localStorage.setItem(ONBOARDED_KEY, 'true');
  },

  // XP constants
  XP: { DAILY_GOAL: 10, MODULE: 5, DICTATION: 15, ONTIME: 20, ONTIME_PROCRASTINATOR_BONUS: 50, LOGIN: 3, POMODORO: 8, QUIZ: 12, DAILY_CHALLENGE: 25, BADGE: 15 } as const,

  // Courses
  getCourses() { return this.get('courses'); },
  updateCourseProgress(id: string, progress: number): { course: Course | undefined; xpGained: number } {
    const courses = this.getCourses();
    const c = courses.find(x => x.id === id);
    let xpGained = 0;
    if (c) {
      const wasNotComplete = c.progress < 100;
      c.progress = Math.min(100, Math.max(0, progress));
      c.completedModules = Math.round(c.totalModules * c.progress / 100);
      this.set('courses', courses);
      if (wasNotComplete && c.progress >= 100) {
        xpGained = this.XP.MODULE;
        this.addXP(xpGained);
      } else if (wasNotComplete) {
        xpGained = this.XP.MODULE;
        this.addXP(xpGained);
      }
    }
    return { course: c, xpGained };
  },
  addCourse(course: Omit<Course, 'id' | 'progress' | 'completedModules'>) {
    const courses = this.getCourses();
    const full: Course = { ...course, id: 'course_' + Date.now(), progress: 0, completedModules: 0 };
    courses.push(full);
    this.set('courses', courses);
    return full;
  },
  deleteCourse(id: string) { this.set('courses', this.getCourses().filter(c => c.id !== id)); },

  // Events
  getEvents() { return this.get('events'); },
  addEvent(evt: Omit<ScheduleEvent, 'id'>) {
    const events = this.getEvents();
    const full: ScheduleEvent = { ...evt, id: 'evt_' + Date.now() };
    events.push(full);
    this.set('events', events);
    return full;
  },
  deleteEvent(id: string) { this.set('events', this.getEvents().filter(e => e.id !== id)); },

  // Deadlines
  getDeadlines() { return this.get('deadlines'); },
  addDeadline(dl: Omit<Deadline, 'id'>) {
    const deadlines = this.getDeadlines();
    const full: Deadline = { ...dl, id: 'dl_' + Date.now() };
    deadlines.push(full);
    this.set('deadlines', deadlines);
    return full;
  },
  deleteDeadline(id: string) { this.set('deadlines', this.getDeadlines().filter(d => d.id !== id)); },
  toggleDeadlineDone(id: string): { dl: Deadline | undefined; xpGained: number } {
    const deadlines = this.getDeadlines();
    const dl = deadlines.find(d => d.id === id);
    let xpGained = 0;
    if (dl) {
      dl.done = !dl.done;
      this.set('deadlines', deadlines);
      if (dl.done) {
        const today = new Date().toISOString().slice(0, 10);
        const isOnTime = dl.dueDate >= today;
        if (isOnTime) {
          const bonus = this.getDiagnostics().procrastinator ? this.XP.ONTIME_PROCRASTINATOR_BONUS : 0;
          xpGained = this.XP.ONTIME + bonus;
          this.addXP(xpGained);
        }
      }
    }
    return { dl, xpGained };
  },

  // Documents (Léa)
  getDocuments() { return this.get('documents'); },

  // Library
  getLibrary() { return this.get('library'); },
  getResourcesByCourse(courseId: string) { return this.getLibrary().filter(r => r.courseId === courseId); },
  getResourcesByCourseAndType(courseId: string, type: string) { return this.getLibrary().filter(r => r.courseId === courseId && r.type === type); },
  getDecksByCourse(courseId: string) { return this.getDecks().filter(d => d.courseId === courseId); },
  getDocumentsByCourseCode(courseCode: string) { return this.getDocuments().filter(d => d.courseCode === courseCode); },
  addResource(res: Omit<Resource, 'id' | 'addedAt'>) {
    const lib = this.getLibrary();
    const full: Resource = { ...res, id: 'res_' + Date.now(), addedAt: new Date().toISOString() };
    lib.push(full);
    this.set('library', lib);
    if (res.type === 'flashcards') {
      const decks = this.getDecks();
      decks.push({ id: full.id, name: full.title, courseId: res.courseId || res.category, cards: [], createdAt: Date.now() });
      this.set('decks', decks);
    }
    return full;
  },
  deleteResource(id: string) {
    this.set('library', this.getLibrary().filter(r => r.id !== id));
    this.set('decks', this.getDecks().filter(d => d.id !== id));
  },

  // Settings
  getSettings() { return this.get('settings'); },
  updateSettings(updates: Partial<Settings>) { const s = { ...this.getSettings(), ...updates }; this.set('settings', s); return s; },

  // Chat
  getChatHistory() { return this.get('chatHistory'); },
  addChatMessage(role: 'user' | 'assistant', content: string) {
    const h = this.getChatHistory();
    h.push({ role, content, timestamp: Date.now() });
    if (h.length > 50) h.splice(0, h.length - 50);
    this.set('chatHistory', h);
  },
  clearChat() { this.set('chatHistory', []); },

  // Bookmarks
  getBookmarks() { return this.get('bookmarks'); },
  toggleBookmark(id: string) {
    const b = this.getBookmarks();
    const idx = b.indexOf(id);
    if (idx === -1) b.push(id); else b.splice(idx, 1);
    this.set('bookmarks', b);
    return idx === -1;
  },
  isBookmarked(id: string) { return this.getBookmarks().includes(id); },

  // Diagnostics
  getDiagnostics() { return this.get('diagnostics'); },
  updateDiagnostics(updates: Partial<Diagnostics>) {
    this.set('diagnostics', { ...this.getDiagnostics(), ...updates });
  },

  // Companion
  getCompanion() { return this.get('companion'); },
  updateCompanion(updates: Partial<Companion>) {
    this.set('companion', { ...this.getCompanion(), ...updates });
  },

  // Achievements
  getAchievements() { return this.get('achievements'); },
  addAchievement(a: Omit<Achievement, 'id'>): Achievement | null {
    const list = this.getAchievements();
    if (list.some(x => x.courseId === a.courseId && x.type === a.type)) return null;
    const full: Achievement = { ...a, id: 'ach_' + Date.now() };
    list.push(full);
    this.set('achievements', list);
    return full;
  },

  // Dictations
  getDictations() { return this.get('dictations'); },
  getDictationsByCourse(courseId: string) { return this.getDictations().filter(d => d.courseId === courseId); },
  addDictation(d: Omit<DictationRecord, 'id'>) {
    const list = this.getDictations();
    const full: DictationRecord = { ...d, id: 'dict_' + Date.now() };
    list.push(full);
    if (list.length > 20) list.splice(0, list.length - 20);
    this.set('dictations', list);
    return full;
  },

  // Flashcard Decks
  getDecks() { return this.get('decks'); },
  getDeckById(id: string) { return this.getDecks().find(d => d.id === id) ?? null; },
  addDeck(d: Omit<FlashcardDeck, 'id' | 'createdAt'>) {
    const decks = this.getDecks();
    const full: FlashcardDeck = { ...d, id: 'deck_' + Date.now(), createdAt: Date.now() };
    decks.push(full);
    this.set('decks', decks);
    return full;
  },
  updateDeck(id: string, updates: Partial<Pick<FlashcardDeck, 'name' | 'cards'>>) {
    const decks = this.getDecks();
    const d = decks.find(x => x.id === id);
    if (d) { Object.assign(d, updates); this.set('decks', decks); }
  },
  deleteDeck(id: string) { this.set('decks', this.getDecks().filter(d => d.id !== id)); },
  addCard(deckId: string, card: Omit<Flashcard, 'id'>) {
    const decks = this.getDecks();
    const deck = decks.find(d => d.id === deckId);
    if (!deck) return null;
    const full: Flashcard = { ...card, id: 'card_' + Date.now() };
    deck.cards.push(full);
    this.set('decks', decks);
    return full;
  },
  updateCard(deckId: string, cardId: string, updates: Partial<Omit<Flashcard, 'id'>>) {
    const decks = this.getDecks();
    const deck = decks.find(d => d.id === deckId);
    const card = deck?.cards.find(c => c.id === cardId);
    if (card) { Object.assign(card, updates); this.set('decks', decks); }
  },
  deleteCard(deckId: string, cardId: string) {
    const decks = this.getDecks();
    const deck = decks.find(d => d.id === deckId);
    if (deck) { deck.cards = deck.cards.filter(c => c.id !== cardId); this.set('decks', decks); }
  },

  // Daily Goal
  getDailyGoal(): DailyGoal {
    const today = new Date().toISOString().slice(0, 10);
    const dg = this.get('dailyGoal');
    if (dg.date !== today) {
      const reset: DailyGoal = { date: today, minutesStudied: 0, goalMetAt: null };
      this.set('dailyGoal', reset);
      return reset;
    }
    return dg;
  },
  updateDailyGoal(deltaMinutes: number): { goalJustMet: boolean } {
    const dg = this.getDailyGoal();
    const goalHours = this.getSettings().studyGoal;
    dg.minutesStudied = Math.max(0, dg.minutesStudied + deltaMinutes);
    const goalMinutes = goalHours * 60;
    const goalJustMet = dg.goalMetAt === null && dg.minutesStudied >= goalMinutes;
    if (goalJustMet) dg.goalMetAt = Date.now();
    this.set('dailyGoal', dg);
    return { goalJustMet };
  },

  // User Progress / XP / Streak
  getUserProgress() { return this.get('userProgress'); },
  addXP(amount: number): number {
    const up = this.getUserProgress();
    up.xp += amount;
    this.set('userProgress', up);
    return up.xp;
  },
  updateStreak(): { streakUpdated: boolean; xpGained: number } {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const up = this.getUserProgress();
    if (up.lastStudiedDate === today) return { streakUpdated: false, xpGained: 0 };
    if (up.lastStudiedDate === yesterday) { up.streak += 1; }
    else { up.streak = 1; }
    up.lastStudiedDate = today;
    if (!up.loginDates.includes(today)) up.loginDates.push(today);
    if (up.loginDates.length > 30) up.loginDates.splice(0, up.loginDates.length - 30);
    up.xp += this.XP.LOGIN;
    this.set('userProgress', up);
    return { streakUpdated: true, xpGained: this.XP.LOGIN };
  },

  // Pomodoro
  getPomodoroSessions() { return this.get('pomodoroSessions'); },
  addPomodoroSession(s: Omit<PomodoroSession, 'id'>) {
    const list = this.getPomodoroSessions();
    const full: PomodoroSession = { ...s, id: 'pom_' + Date.now() };
    list.push(full);
    if (list.length > 100) list.splice(0, list.length - 100);
    this.set('pomodoroSessions', list);
    return full;
  },

  // Quiz
  getQuizAttempts() { return this.get('quizAttempts'); },
  getQuizAttemptsByCourse(courseId: string) { return this.getQuizAttempts().filter(q => q.courseId === courseId); },
  getQuizById(id: string) { return this.getQuizAttempts().find(q => q.id === id) ?? null; },
  addQuizAttempt(a: Omit<QuizAttempt, 'id'>) {
    const list = this.getQuizAttempts();
    const full: QuizAttempt = { ...a, id: 'quiz_' + Date.now() };
    list.push(full);
    if (list.length > 50) list.splice(0, list.length - 50);
    this.set('quizAttempts', list);
    return full;
  },
  updateQuizAttempt(id: string, updates: Partial<QuizAttempt>) {
    const list = this.getQuizAttempts();
    const q = list.find(x => x.id === id);
    if (q) { Object.assign(q, updates); this.set('quizAttempts', list); }
  },
  deleteQuizAttempt(id: string) { this.set('quizAttempts', this.getQuizAttempts().filter(q => q.id !== id)); },

  // Study Sessions
  getStudySessions() { return this.get('studySessions'); },
  addStudySession(s: StudySession) {
    const list = this.getStudySessions();
    list.push(s);
    if (list.length > 200) list.splice(0, list.length - 200);
    this.set('studySessions', list);
  },

  // Daily Challenge
  getDailyChallenge() { return this.get('dailyChallenge'); },
  setDailyChallenge(c: DailyChallenge) { this.set('dailyChallenge', c); },
  updateChallengeProgress(delta: number): { completed: boolean } {
    const c = this.getDailyChallenge();
    if (!c || c.completed) return { completed: false };
    c.currentValue = Math.min(c.targetValue, c.currentValue + delta);
    const justCompleted = c.currentValue >= c.targetValue && !c.completed;
    if (justCompleted) { c.completed = true; c.xpAwarded = true; this.addXP(this.XP.DAILY_CHALLENGE); }
    this.set('dailyChallenge', c);
    return { completed: justCompleted };
  },

  // Streak Badges
  getStreakBadges() { return this.get('streakBadges'); },
  checkAndUnlockBadges(streak: number): StreakBadge[] {
    const badges = this.getStreakBadges();
    const newly: StreakBadge[] = [];
    for (const b of badges) {
      if (b.unlockedAt === null && streak >= b.milestone) {
        b.unlockedAt = Date.now();
        newly.push(b);
        this.addXP(this.XP.BADGE);
      }
    }
    if (newly.length) this.set('streakBadges', badges);
    return newly;
  },

  // Card Reviews (Spaced Repetition)
  getCardReviews() { return this.get('cardReviews'); },
  getCardReview(cardId: string) { return this.getCardReviews().find(r => r.cardId === cardId) ?? null; },
  upsertCardReview(review: CardReviewData) {
    const list = this.getCardReviews();
    const idx = list.findIndex(r => r.cardId === review.cardId);
    if (idx >= 0) list[idx] = review; else list.push(review);
    this.set('cardReviews', list);
  },

  // Personal Records
  getPersonalRecords() { return this.get('personalRecords'); },
  updatePersonalRecords() {
    const pr = this.getPersonalRecords();
    const up = this.getUserProgress();
    if (up.streak > pr.bestStreak) pr.bestStreak = up.streak;
    this.set('personalRecords', pr);
  },
  updateDailyXPRecord(xpToday: number) {
    const pr = this.getPersonalRecords();
    const today = new Date().toISOString().slice(0, 10);
    if (xpToday > pr.mostXPInOneDay.amount) {
      pr.mostXPInOneDay = { date: today, amount: xpToday };
      this.set('personalRecords', pr);
    }
  },

  // Friends
  getFriends() { return this.get('friends'); },
  addFriend(f: Omit<Friend, 'id'>) {
    const friends = this.getFriends();
    const full: Friend = { ...f, id: 'friend_' + Date.now() };
    friends.push(full);
    this.set('friends', friends);
    return full;
  },
  removeFriend(id: string) { this.set('friends', this.getFriends().filter(f => f.id !== id)); },

  // Institution
  getInstitution() { return this.get('institution'); },
  setInstitution(inst: Institution) { this.set('institution', inst); },

  // Social Events
  getSocialEvents() { return this.get('socialEvents'); },
  addSocialEvent(evt: Omit<SocialEvent, 'id'>) {
    const events = this.getSocialEvents();
    const full: SocialEvent = { ...evt, id: 'sevt_' + Date.now() };
    events.push(full);
    this.set('socialEvents', events);
    return full;
  },

  // Participations
  getParticipations() { return this.get('participations'); },
  joinEvent(eventId: string) {
    const parts = this.getParticipations();
    if (parts.some(p => p.eventId === eventId)) return;
    parts.push({ eventId, joinedAt: Date.now() });
    this.set('participations', parts);
  },
  leaveEvent(eventId: string) {
    this.set('participations', this.getParticipations().filter(p => p.eventId !== eventId));
    // Also remove user from event participants array
    const events = this.getSocialEvents();
    const evt = events.find(e => e.id === eventId);
    if (evt) {
      evt.participants = evt.participants.filter(p => p !== '__self__');
      this.set('socialEvents', events);
    }
  },
  joinEventWithParticipant(eventId: string) {
    this.joinEvent(eventId);
    const events = this.getSocialEvents();
    const evt = events.find(e => e.id === eventId);
    if (evt && !evt.participants.includes('__self__')) {
      evt.participants.push('__self__');
      this.set('socialEvents', events);
    }
  },
};
