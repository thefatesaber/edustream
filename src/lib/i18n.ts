export type Lang = 'en' | 'fr';
export type Vars = Record<string, string | number>;

export interface Translations {
  nav: {
    dashboard: string; library: string; courses: string;
    schedule: string; settings: string; omnivox: string;
    profile: string; game: string; teacher: string; apps: string;
    pomodoro: string; stats: string;
    social: string;
  };
  common: {
    add: string; cancel: string; save: string; delete: string; back: string;
    continue: string; getStarted: string; search: string; loading: string;
    complete: string; completed: string; completeModule: string;
    done: string; resume: string; review: string; next: string; enable: string;
    startQuiz: string; resetAllData: string; changePassword: string;
    saveChanges: string; settingsSaved: string;
    addResource: string; addCourse: string; addEvent: string; addDeadline: string;
  };
  dashboard: {
    welcomeBack: string; subtitle: string;
    upcomingDeadlines: string; noDeadlines: string; recentActivity: string;
    noCourses: string; addACourse: string;
    modulesRemaining: string; overdue: string;
    dueIn: string; dueInPlural: string; doneLabel: string; showLess: string;
  };
  courses: {
    title: string; subtitle: string; noCourses: string;
    name: string; category: string; description: string; modules: string; firstTopic: string;
    percentComplete: string; nextLabel: string; leftLabel: string; modulesLabel: string;
    catMath: string; catSciences: string; catHumanities: string;
    catEconomics: string; catCS: string; catLanguages: string; deleteConfirm: string;
  };
  schedule: {
    title: string; thisWeek: string; addEvent: string;
    titleField: string; day: string; color: string; start: string; duration: string;
    colorBlue: string; colorPurple: string; colorOrange: string; colorRed: string;
    days: string[];
    dur30: string; dur1h: string; dur1h30: string; dur2h: string; dur3h: string;
    eventPlaceholder: string;
    today: string;
    viewEvent: string; view1Day: string; view5Days: string; view7Days: string; viewMonth: string;
    noEvents: string; allDay: string; deadline: string;
  };
  library: {
    title: string; subtitle: string; resources: string;
    typeNotes: string; typePdf: string; typeVideo: string; typeQuiz: string; typeFlashcards: string;
    titleField: string; typeField: string; categoryField: string; descField: string; optional: string;
    percentRead: string;
  };
  ai: {
    title: string; poweredBy: string; quickActions: string;
    summarize: string; insights: string; optimize: string;
    placeholder: string; greeting: string; clearChat: string;
    promptSummarize: string; promptInsights: string; promptPlan: string;
    noResponse: string; cancelled: string; error: string;
  };
  settings: {
    title: string; subtitle: string;
    profileInfo: string; profileDesc: string; fullName: string; email: string;
    aiAssistant: string; aiDesc: string; aiConnected: string;
    omnivoxTitle: string; omnivoxDesc: string; omnivoxCollege: string;
    matricule: string; password: string; sync: string; syncing: string;
    lastSync: string; omnivoxPrivacy: string;
    studyPrefs: string; studyPrefsDesc: string;
    weeklyGoal: string; weeklyGoalDesc: string; hrs: string; learningStyle: string;
    styleVisual: string; styleAuditory: string; styleKinesthetic: string; styleReading: string;
    notifications: string; notifDesc: string;
    emailNotif: string; emailNotifDesc: string;
    pushNotif: string; pushNotifDesc: string;
    smsNotif: string; smsNotifDesc: string;
    security: string; securityDesc: string;
    twoFactor: string; twoFactorDesc: string;
    language: string; languageDesc: string;
    syncSuccess: string; syncErrorEmpty: string; syncErrorServer: string; syncErrorConnect: string;
    darkMode: string; darkModeDesc: string;
  };
  onboarding: {
    title: string; step0Subtitle: string; step1Subtitle: string;
    fullName: string; emailAddress: string; howLearnBest: string;
    weeklyGoal: string; hrsWeek: string;
    styleVisual: string; styleAuditory: string; styleHandsOn: string; styleReading: string;
  };
  profile: {
    title: string; subtitle: string;
    tabProfile: string; tabAchievements: string; tabCompanion: string;
    diagnosticsTitle: string; diagnosticsDesc: string;
    adhd: string; dyslexia: string; colorBlindness: string;
    cbNone: string; cbDeuteranopia: string; cbProtanopia: string; cbTritanopia: string;
    anxiety: string; procrastinator: string;
    avatarTitle: string; pickAvatar: string;
    companionTitle: string; companionCat: string; companionPlant: string; companionDog: string;
    xp: string; streak: string; streakDays: string; level: string;
    noAchievements: string; earnedOn: string;
    applySkin: string; skinApplied: string;
  };
  gamification: {
    xpEarned: string; dailyGoalMet: string; newAchievement: string;
    moduleComplete: string; dictationComplete: string; assignmentOnTime: string;
    streakContinued: string; screenTimeWarning: string; screenTimeMsg: string;
    takePause: string; todayStudied: string;
  };
  dictation: {
    title: string; enterNotes: string; notesPlaceholder: string;
    summarize: string; summaryTitle: string; startDictation: string;
    accuracy: string; wpm: string; results: string; tryAgain: string;
    backToCourse: string; dyslexiaMode: string;
  };
  game: {
    title: string; flip: string; correct: string; wrong: string;
    score: string; timeLeft: string; gameOver: string; playAgain: string;
    lobbyTitle: string; generateCode: string; joinCode: string;
    startGame: string; waitingPlayers: string; shareUrl: string;
    editCards: string; addCard: string; cardFront: string; cardBack: string; deleteCard: string;
  };
  teacher: {
    title: string; teacherMode: string; teacherModeDesc: string;
    uploadTitle: string; uploadDesc: string; pasteContent: string;
    contentPlaceholder: string; importCourse: string; classCode: string;
    createClass: string; pushDeckTitle: string;
  };
  apps: {
    title: string; subtitle: string; openApp: string;
  };
  smart: {
    suggestionTitle: string; examIn: string; lastScore: string; timeCommit: string;
    openCourse: string; noSuggestion: string; tonightTitle: string; loading: string;
    overloaded: string; spreadWork: string;
  };
  integrations: {
    title: string; exportCalendar: string; exportDesc: string; downloadIcs: string; openGoogleCal: string;
  };
  courseDetail: {
    materials: string; tabDocuments: string; tabNotes: string; tabVideos: string;
    tabQuizzes: string; tabFlashcards: string; addMaterial: string; resyncOmnivox: string;
    generateFlashcards: string; howMany: string; generating: string; saveAsDeck: string;
    noDocuments: string; noNotes: string; noVideos: string; noQuizzes: string; noFlashcards: string;
    generatedCards: string; cardsGenerated: string; overview: string; description: string;
    addTitle: string; addType: string; addDesc: string;
  };
  pomodoro: {
    title: string; work: string; shortBreak: string; longBreak: string;
    start: string; pause: string; reset: string; skip: string;
    sessionComplete: string; selectCourse: string; noCourse: string;
    sessionsToday: string; totalFocus: string;
  };
  quiz: {
    generateQuiz: string; generating: string; questionOf: string;
    results: string; score: string; correct: string; incorrect: string;
    trueLabel: string; falseLabel: string; history: string; noHistory: string;
  };
  stats: {
    title: string; subtitle: string; studyTime: string; streakCalendar: string;
    topCourses: string; totalSessions: string; avgSession: string;
    thisWeek: string; noData: string; minutes: string; hours: string;
  };
  challenge: {
    title: string; completed: string; progress: string; bonusXP: string;
  };
  badges: {
    title: string; locked: string; unlocked: string;
  };
  spacedRep: {
    easy: string; medium: string; hard: string; dueToday: string;
  };
  records: {
    title: string; bestStreak: string; mostXP: string;
    fastestQuiz: string; totalCards: string; days: string;
  };
  pdfExport: {
    exportPdf: string; courseSummary: string;
  };
}

/** Pure interpolation — replaces {key} tokens with vars[key] */
export function t(str: string, vars?: Vars): string {
  if (!vars) return str;
  return str.replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`
  );
}

export const en: Translations = {
  nav: {
    dashboard: 'Dashboard', library: 'Library', courses: 'Courses',
    schedule: 'Schedule', settings: 'Settings', omnivox: 'Omnivox',
    profile: 'Profile', game: 'Game', teacher: 'Teacher', apps: 'Apps',
    pomodoro: 'Pomodoro', stats: 'Statistics',
    social: 'Social',
  },
  common: {
    add: 'Add', cancel: 'Cancel', save: 'Save', delete: 'Delete', back: 'Back',
    continue: 'Continue', getStarted: 'Get Started', search: 'Search...', loading: 'Loading...',
    complete: 'Complete', completed: 'Completed!', completeModule: 'Complete Module',
    done: 'Done!', resume: 'Resume', review: 'Review', next: 'Next', enable: 'Enable',
    startQuiz: 'Start Quiz', resetAllData: 'Reset All Data', changePassword: 'Change Password',
    saveChanges: 'Save Changes', settingsSaved: 'Settings saved!',
    addResource: 'Add Resource', addCourse: 'Add Course',
    addEvent: 'Add Event', addDeadline: 'Add Deadline',
  },
  dashboard: {
    welcomeBack: 'Welcome back, {userName}!',
    subtitle: 'Ready to tackle your next study session?',
    upcomingDeadlines: 'Upcoming Deadlines',
    noDeadlines: 'No deadlines yet. Click + to add one.',
    recentActivity: 'Recent Activity',
    noCourses: 'No courses yet. Add your first one to start tracking your progress.',
    addACourse: 'Add a Course',
    modulesRemaining: '{count} modules remaining',
    overdue: 'Overdue!',
    dueIn: 'Due in {days} day',
    dueInPlural: 'Due in {days} days',
    doneLabel: 'Completed',
    showLess: 'Show less',
  },
  courses: {
    title: 'My Courses',
    subtitle: 'Continue your scholarly journey through curated academic paths.',
    noCourses: 'No courses yet. Add your first course!',
    name: 'Name', category: 'Category', description: 'Description',
    modules: 'Modules', firstTopic: 'First Topic',
    percentComplete: '{pct}% Complete',
    nextLabel: 'Next: {topic}',
    leftLabel: '{count} left',
    modulesLabel: '{done}/{total} modules',
    catMath: 'Mathematics', catSciences: 'Sciences', catHumanities: 'Humanities',
    catEconomics: 'Economics', catCS: 'Computer Science', catLanguages: 'Languages',
    deleteConfirm: 'Delete this course?',
  },
  schedule: {
    title: 'Academic Schedule', thisWeek: 'This Week', addEvent: 'Add Event',
    titleField: 'Title', day: 'Day', color: 'Color', start: 'Start', duration: 'Duration',
    colorBlue: 'Blue', colorPurple: 'Purple', colorOrange: 'Orange', colorRed: 'Red',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    dur30: '30 min', dur1h: '1h', dur1h30: '1h30', dur2h: '2h', dur3h: '3h',
    eventPlaceholder: 'Biology Review',
    today: 'Today',
    viewEvent: 'Events', view1Day: '1 Day', view5Days: '5 Days', view7Days: '7 Days', viewMonth: 'Month',
    noEvents: 'No events — sync Omnivox in Settings.', allDay: 'All day', deadline: 'Deadline',
  },
  library: {
    title: 'Resource Library',
    subtitle: 'Access your curated study materials, lecture recordings, and collaborative notes.',
    resources: '{count} resources',
    typeNotes: 'Notes', typePdf: 'PDF', typeVideo: 'Video', typeQuiz: 'Quiz', typeFlashcards: 'Flashcards',
    titleField: 'Title', typeField: 'Type', categoryField: 'Category',
    descField: 'Description', optional: 'Optional...', percentRead: '{pct}% Read',
  },
  ai: {
    title: 'Study Assistant', poweredBy: 'Powered by AI',
    quickActions: 'Quick Actions',
    summarize: 'Summarize my top course',
    insights: 'Show study insights',
    optimize: 'Optimize my schedule',
    placeholder: 'Ask anything about your courses...',
    greeting: "Hi! I'm your AI study assistant. Ask me anything about your courses, or use the quick actions below.",
    clearChat: 'Clear chat',
    promptSummarize: 'Give me a quick summary of the key concepts in my course "{name}".',
    promptInsights: 'Analyze my progress and give me 3 personalized tips.',
    promptPlan: 'Suggest an optimized study plan for this week based on my deadlines.',
    noResponse: "Couldn't generate a response.",
    cancelled: 'Cancelled.',
    error: 'Error: {msg}',
  },
  settings: {
    title: 'Account Settings',
    subtitle: 'Manage your academic profile, preferences, and security.',
    profileInfo: 'Profile Information', profileDesc: 'Update your personal details.',
    fullName: 'Full Name', email: 'Email',
    aiAssistant: 'AI Assistant', aiDesc: 'Your study assistant configuration.',
    aiConnected: 'AI connected',
    omnivoxTitle: 'Omnivox CSTJ',
    omnivoxDesc: 'Import your courses, schedule, and evaluations from the college portal.',
    omnivoxCollege: 'Cégep de Saint-Jérôme — cstj.omnivox.ca',
    matricule: 'Matricule (No DA)', password: 'Password',
    sync: 'Sync', syncing: 'Syncing...',
    lastSync: 'Last sync: {ts}',
    omnivoxPrivacy: 'Your credentials are not stored. The password is sent directly to Omnivox via the server.',
    studyPrefs: 'Study Preferences', studyPrefsDesc: 'Customize how you learn.',
    weeklyGoal: 'Weekly Study Goal', weeklyGoalDesc: 'Target hours per week.',
    hrs: 'hrs', learningStyle: 'Learning Style',
    styleVisual: 'Visual Learner', styleAuditory: 'Auditory',
    styleKinesthetic: 'Kinesthetic', styleReading: 'Reading/Writing',
    notifications: 'Notifications', notifDesc: 'Manage alerts.',
    emailNotif: 'Email Notifications', emailNotifDesc: 'Weekly summaries and course updates.',
    pushNotif: 'Push Notifications', pushNotifDesc: 'Real-time study reminders.',
    smsNotif: 'SMS Alerts', smsNotifDesc: 'Critical deadline warnings.',
    security: 'Security', securityDesc: 'Protect your account.',
    twoFactor: 'Two-Factor Authentication', twoFactorDesc: 'Extra layer of security.',
    language: 'Language', languageDesc: 'Switch the app interface language.',
    syncSuccess: 'Synced! {courses} courses, {events} sessions, {deadlines} evaluations imported.',
    syncErrorEmpty: 'Enter your student ID and password.',
    syncErrorServer: 'Sync error.',
    syncErrorConnect: 'Unable to reach the server.',
    darkMode: 'Dark Mode', darkModeDesc: 'Switch to a dark interface.',
  },
  onboarding: {
    title: 'Welcome to EtudIrA',
    step0Subtitle: 'Create your study profile to get started',
    step1Subtitle: 'Customize your learning experience',
    fullName: 'Full Name', emailAddress: 'Email Address',
    howLearnBest: 'How do you learn best?',
    weeklyGoal: 'Weekly study goal', hrsWeek: 'hrs/week',
    styleVisual: 'Visual', styleAuditory: 'Auditory', styleHandsOn: 'Hands-on', styleReading: 'Reading',
  },
  profile: {
    title: 'My Profile', subtitle: 'Your learning identity and achievements.',
    tabProfile: 'Profile', tabAchievements: 'Achievements', tabCompanion: 'Companion',
    diagnosticsTitle: 'Accessibility & Learning',
    diagnosticsDesc: 'Configure accessibility options to improve your study experience.',
    adhd: 'ADHD — Focus Mode (25 min breaks)', dyslexia: 'Dyslexia — Enhanced Readability',
    colorBlindness: 'Color Blindness',
    cbNone: 'None', cbDeuteranopia: 'Deuteranopia', cbProtanopia: 'Protanopia', cbTritanopia: 'Tritanopia',
    anxiety: 'Anxiety — Gentle Mode', procrastinator: 'Procrastinator — Extra Reminders',
    avatarTitle: 'Avatar', pickAvatar: 'Pick an Avatar',
    companionTitle: 'Study Companion', companionCat: 'Cat', companionPlant: 'Plant', companionDog: 'Dog',
    xp: 'XP', streak: 'Streak', streakDays: 'day streak', level: 'Level',
    noAchievements: 'No achievements yet. Complete modules and deadlines to earn medals!',
    earnedOn: 'Earned on {date}',
    applySkin: 'Apply as skin', skinApplied: 'Skin applied!',
  },
  gamification: {
    xpEarned: '+{amount} XP earned',
    dailyGoalMet: 'Daily goal met! 🎯',
    newAchievement: 'New achievement!',
    moduleComplete: 'Module completed!',
    dictationComplete: 'Dictation completed!',
    assignmentOnTime: 'Assignment on time!',
    streakContinued: 'Streak continued!',
    screenTimeWarning: 'Screen time reminder',
    screenTimeMsg: "You've been studying for 45 minutes. Time for a short break!",
    takePause: 'Take a break',
    todayStudied: '{minutes}/{goal} min studied today',
  },
  dictation: {
    title: 'Dictation Exercise',
    enterNotes: 'Enter your notes',
    notesPlaceholder: 'Paste your course notes here...',
    summarize: 'Summarize',
    summaryTitle: 'Generated Summary',
    startDictation: 'Start Dictation',
    accuracy: 'Accuracy',
    wpm: 'WPM',
    results: 'Results',
    tryAgain: 'Try Again',
    backToCourse: 'Back to Courses',
    dyslexiaMode: 'Dyslexia mode active',
  },
  game: {
    title: 'Flashcard Game',
    flip: 'Flip Card',
    correct: 'Correct',
    wrong: 'Wrong',
    score: 'Score: {score}',
    timeLeft: '{time}s left',
    gameOver: 'Game Over!',
    playAgain: 'Play Again',
    lobbyTitle: 'Game Lobby',
    generateCode: 'Generate Code',
    joinCode: 'Join with Code',
    startGame: 'Start Game',
    waitingPlayers: 'Waiting for players...',
    shareUrl: 'Share this URL',
    editCards: 'Edit Cards',
    addCard: 'Add Card',
    cardFront: 'Front (Question)',
    cardBack: 'Back (Answer)',
    deleteCard: 'Delete card',
  },
  teacher: {
    title: 'Teacher Dashboard',
    teacherMode: 'Teacher Mode',
    teacherModeDesc: 'Enable to access teacher tools for creating and sharing content.',
    uploadTitle: 'Import Course Plan',
    uploadDesc: 'Paste your course plan text to automatically create a course.',
    pasteContent: 'Paste Course Content',
    contentPlaceholder: 'Paste your course plan here...',
    importCourse: 'Create Course',
    classCode: 'Class Code',
    createClass: 'Generate Class Code',
    pushDeckTitle: 'Push Flashcard Deck',
  },
  apps: {
    title: 'Recommended Apps',
    subtitle: 'Boost your productivity with these hand-picked study tools.',
    openApp: 'Open App',
  },
  smart: {
    suggestionTitle: '💡 Study Suggestion',
    examIn: '{title} is due in {days} day(s). Consider reviewing {course} now.',
    lastScore: 'Last score: {score}%',
    timeCommit: '~{minutes} min',
    openCourse: 'Open Course',
    noSuggestion: 'All caught up!',
    tonightTitle: '🌙 Tonight\'s Recommendation',
    loading: 'Loading recommendation...',
    overloaded: 'You have 3+ deadlines this week. Consider spreading your workload.',
    spreadWork: 'View Schedule',
  },
  integrations: {
    title: 'Calendar Integration',
    exportCalendar: 'Export to Calendar',
    exportDesc: 'Download your deadlines as an .ics file to import into any calendar app.',
    downloadIcs: 'Download .ics',
    openGoogleCal: 'Open Google Calendar',
  },
  courseDetail: {
    materials: 'Course Materials',
    tabDocuments: 'Documents',
    tabNotes: 'Notes',
    tabVideos: 'Videos',
    tabQuizzes: 'Quizzes',
    tabFlashcards: 'Flashcards',
    addMaterial: 'Add Material',
    resyncOmnivox: 'Re-sync Omnivox',
    generateFlashcards: 'Generate with AI',
    howMany: 'How many cards?',
    generating: 'Generating...',
    saveAsDeck: 'Save as Deck',
    noDocuments: 'No documents yet.',
    noNotes: 'No notes yet.',
    noVideos: 'No videos yet.',
    noQuizzes: 'No quizzes yet.',
    noFlashcards: 'No flashcard decks yet.',
    generatedCards: '{count} cards generated!',
    cardsGenerated: 'cards generated',
    overview: 'Overview',
    description: 'Description',
    addTitle: 'Title',
    addType: 'Type',
    addDesc: 'Description',
  },
  pomodoro: {
    title: 'Pomodoro Timer', work: 'Focus', shortBreak: 'Short Break', longBreak: 'Long Break',
    start: 'Start', pause: 'Pause', reset: 'Reset', skip: 'Skip',
    sessionComplete: 'Session complete! +{xp} XP', selectCourse: 'Select a course', noCourse: 'No course',
    sessionsToday: '{count} sessions today', totalFocus: '{minutes} min focused',
  },
  quiz: {
    generateQuiz: 'Generate Quiz', generating: 'Generating...', questionOf: 'Question {current}/{total}',
    results: 'Quiz Results', score: '{score}/{total}', correct: 'Correct!', incorrect: 'Incorrect',
    trueLabel: 'True', falseLabel: 'False', history: 'Quiz History', noHistory: 'No quizzes taken yet.',
  },
  stats: {
    title: 'Study Statistics', subtitle: 'Track your study habits and progress.',
    studyTime: 'Study Time', streakCalendar: 'Streak Calendar', topCourses: 'Top Courses',
    totalSessions: 'Total Sessions', avgSession: 'Avg Session',
    thisWeek: 'This Week', noData: 'No study data yet. Start a Pomodoro session!',
    minutes: 'min', hours: 'h',
  },
  challenge: {
    title: 'Daily Challenge', completed: 'Challenge completed! +{xp} XP',
    progress: '{current}/{target}', bonusXP: '+{xp} XP',
  },
  badges: { title: 'Streak Badges', locked: 'Locked', unlocked: 'Unlocked' },
  spacedRep: { easy: 'Easy', medium: 'Medium', hard: 'Hard', dueToday: '{count} cards due for review' },
  records: { title: 'Personal Records', bestStreak: 'Best Streak', mostXP: 'Most XP in a Day', fastestQuiz: 'Best Quiz', totalCards: 'Flashcards Reviewed', days: 'days' },
  pdfExport: { exportPdf: 'Export PDF', courseSummary: 'Course Summary' },
};

export const fr: Translations = {
  nav: {
    dashboard: 'Tableau de bord', library: 'Bibliothèque', courses: 'Cours',
    schedule: 'Horaire', settings: 'Paramètres', omnivox: 'Omnivox',
    profile: 'Profil', game: 'Jeu', teacher: 'Enseignant', apps: 'Applications',
    pomodoro: 'Pomodoro', stats: 'Statistiques',
    social: 'Social',
  },
  common: {
    add: 'Ajouter', cancel: 'Annuler', save: 'Enregistrer', delete: 'Supprimer', back: 'Retour',
    continue: 'Continuer', getStarted: 'Commencer', search: 'Rechercher...', loading: 'Chargement...',
    complete: 'Compléter', completed: 'Complété!', completeModule: 'Compléter le module',
    done: 'Terminé!', resume: 'Reprendre', review: 'Réviser', next: 'Suivant', enable: 'Activer',
    startQuiz: 'Démarrer le quiz', resetAllData: 'Réinitialiser les données',
    changePassword: 'Changer le mot de passe',
    saveChanges: 'Enregistrer', settingsSaved: 'Paramètres sauvegardés!',
    addResource: 'Ajouter une ressource', addCourse: 'Ajouter un cours',
    addEvent: 'Ajouter un événement', addDeadline: 'Ajouter une échéance',
  },
  dashboard: {
    welcomeBack: 'Bon retour, {userName}!',
    subtitle: "Prêt pour votre prochaine séance d'étude?",
    upcomingDeadlines: 'Prochaines échéances',
    noDeadlines: 'Aucune échéance. Cliquez sur + pour en ajouter une.',
    recentActivity: 'Activité récente',
    noCourses: 'Aucun cours. Ajoutez-en un pour suivre votre progression.',
    addACourse: 'Ajouter un cours',
    modulesRemaining: '{count} modules restants',
    overdue: 'En retard!',
    dueIn: 'Dans {days} jour',
    dueInPlural: 'Dans {days} jours',
    doneLabel: 'Complété',
    showLess: 'Voir moins',
  },
  courses: {
    title: 'Mes cours',
    subtitle: 'Poursuivez votre parcours académique à travers des programmes sélectionnés.',
    noCourses: 'Aucun cours. Ajoutez votre premier cours!',
    name: 'Nom', category: 'Catégorie', description: 'Description',
    modules: 'Modules', firstTopic: 'Premier sujet',
    percentComplete: '{pct}% complété',
    nextLabel: 'Suivant: {topic}',
    leftLabel: '{count} restants',
    modulesLabel: '{done}/{total} modules',
    catMath: 'Mathématiques', catSciences: 'Sciences', catHumanities: 'Sciences humaines',
    catEconomics: 'Économie', catCS: 'Informatique', catLanguages: 'Langues',
    deleteConfirm: 'Supprimer ce cours?',
  },
  schedule: {
    title: 'Horaire académique', thisWeek: 'Cette semaine', addEvent: 'Ajouter un événement',
    titleField: 'Titre', day: 'Jour', color: 'Couleur', start: 'Début', duration: 'Durée',
    colorBlue: 'Bleu', colorPurple: 'Violet', colorOrange: 'Orange', colorRed: 'Rouge',
    days: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
    dur30: '30 min', dur1h: '1h', dur1h30: '1h30', dur2h: '2h', dur3h: '3h',
    eventPlaceholder: 'Révision de biologie',
    today: "Aujourd'hui",
    viewEvent: 'Événements', view1Day: '1 Jour', view5Days: '5 Jours', view7Days: '7 Jours', viewMonth: 'Mois',
    noEvents: 'Aucun cours — synchronisez Omnivox dans les Paramètres.', allDay: 'Toute la journée', deadline: 'Échéance',
  },
  library: {
    title: 'Bibliothèque de ressources',
    subtitle: "Accédez à vos ressources d'étude, enregistrements de cours et notes collaboratives.",
    resources: '{count} ressources',
    typeNotes: 'Notes', typePdf: 'PDF', typeVideo: 'Vidéo', typeQuiz: 'Quiz', typeFlashcards: 'Fiches',
    titleField: 'Titre', typeField: 'Type', categoryField: 'Catégorie',
    descField: 'Description', optional: 'Facultatif...', percentRead: '{pct}% lu',
  },
  ai: {
    title: "Assistant d'étude", poweredBy: 'Propulsé par IA',
    quickActions: 'Actions rapides',
    summarize: 'Résumer mon cours principal',
    insights: 'Afficher les statistiques',
    optimize: 'Optimiser mon horaire',
    placeholder: 'Posez une question sur vos cours...',
    greeting: "Bonjour! Je suis votre assistant d'étude IA. Posez-moi des questions sur vos cours ou utilisez les actions rapides.",
    clearChat: 'Effacer la conversation',
    promptSummarize: 'Fais-moi un résumé rapide des concepts clés de mon cours "{name}".',
    promptInsights: 'Analyse ma progression et donne-moi 3 conseils personnalisés.',
    promptPlan: "Propose-moi un plan d'étude optimisé pour cette semaine basé sur mes deadlines.",
    noResponse: "Je n'ai pas pu générer de réponse.",
    cancelled: 'Annulé.',
    error: 'Erreur: {msg}',
  },
  settings: {
    title: 'Paramètres du compte',
    subtitle: 'Gérez votre profil académique, vos préférences et votre sécurité.',
    profileInfo: 'Informations de profil', profileDesc: 'Mettez à jour vos informations personnelles.',
    fullName: 'Nom complet', email: 'Courriel',
    aiAssistant: 'Assistant IA', aiDesc: "Configuration de votre assistant d'étude.",
    aiConnected: 'IA connectée',
    omnivoxTitle: 'Omnivox CSTJ',
    omnivoxDesc: 'Importez vos cours, horaire et évaluations depuis le portail du cégep.',
    omnivoxCollege: 'Cégep de Saint-Jérôme — cstj.omnivox.ca',
    matricule: 'Matricule (No DA)', password: 'Mot de passe',
    sync: 'Synchroniser', syncing: 'Synchronisation...',
    lastSync: 'Dernier sync: {ts}',
    omnivoxPrivacy: 'Vos identifiants ne sont pas stockés. Le mot de passe est envoyé directement à Omnivox via le serveur.',
    studyPrefs: "Préférences d'étude", studyPrefsDesc: 'Personnalisez votre apprentissage.',
    weeklyGoal: 'Objectif hebdomadaire', weeklyGoalDesc: 'Heures cibles par semaine.',
    hrs: 'h', learningStyle: "Style d'apprentissage",
    styleVisual: 'Visuel', styleAuditory: 'Auditif', styleKinesthetic: 'Kinesthésique', styleReading: 'Lecture/Écriture',
    notifications: 'Notifications', notifDesc: 'Gérer les alertes.',
    emailNotif: 'Notifications par courriel', emailNotifDesc: 'Résumés hebdomadaires et mises à jour de cours.',
    pushNotif: 'Notifications push', pushNotifDesc: "Rappels d'étude en temps réel.",
    smsNotif: 'Alertes SMS', smsNotifDesc: "Avertissements d'échéances critiques.",
    security: 'Sécurité', securityDesc: 'Protégez votre compte.',
    twoFactor: 'Authentification à deux facteurs', twoFactorDesc: 'Couche de sécurité supplémentaire.',
    language: 'Langue', languageDesc: "Changer la langue de l'interface.",
    syncSuccess: 'Synchronisé! {courses} cours, {events} périodes, {deadlines} évaluations importés.',
    syncErrorEmpty: 'Entrez votre matricule et mot de passe.',
    syncErrorServer: 'Erreur de synchronisation.',
    syncErrorConnect: 'Impossible de joindre le serveur.',
    darkMode: 'Mode sombre', darkModeDesc: "Activer l'interface en mode sombre.",
  },
  onboarding: {
    title: 'Bienvenue sur EtudIrA',
    step0Subtitle: "Créez votre profil d'étude pour commencer",
    step1Subtitle: "Personnalisez votre expérience d'apprentissage",
    fullName: 'Nom complet', emailAddress: 'Adresse courriel',
    howLearnBest: 'Comment apprenez-vous le mieux?',
    weeklyGoal: "Objectif d'étude hebdomadaire", hrsWeek: 'h/sem',
    styleVisual: 'Visuel', styleAuditory: 'Auditif', styleHandsOn: 'Pratique', styleReading: 'Lecture',
  },
  profile: {
    title: 'Mon profil', subtitle: 'Votre identité et vos accomplissements.',
    tabProfile: 'Profil', tabAchievements: 'Succès', tabCompanion: 'Compagnon',
    diagnosticsTitle: 'Accessibilité et apprentissage',
    diagnosticsDesc: "Configurez les options d'accessibilité pour améliorer votre expérience.",
    adhd: 'TDAH — Mode concentration (pauses 25 min)', dyslexia: 'Dyslexie — Lisibilité améliorée',
    colorBlindness: 'Daltonisme',
    cbNone: 'Aucun', cbDeuteranopia: 'Deutéranopie', cbProtanopia: 'Protanopie', cbTritanopia: 'Tritanopie',
    anxiety: 'Anxiété — Mode doux', procrastinator: 'Procrastination — Rappels supplémentaires',
    avatarTitle: 'Avatar', pickAvatar: 'Choisir un avatar',
    companionTitle: "Compagnon d'étude", companionCat: 'Chat', companionPlant: 'Plante', companionDog: 'Chien',
    xp: 'XP', streak: 'Série', streakDays: 'jours consécutifs', level: 'Niveau',
    noAchievements: 'Aucun succès pour le moment. Complétez des modules pour gagner des médailles!',
    earnedOn: 'Obtenu le {date}',
    applySkin: 'Appliquer comme skin', skinApplied: 'Skin appliqué!',
  },
  gamification: {
    xpEarned: '+{amount} XP gagnés',
    dailyGoalMet: 'Objectif journalier atteint! 🎯',
    newAchievement: 'Nouveau succès!',
    moduleComplete: 'Module complété!',
    dictationComplete: 'Dictée complétée!',
    assignmentOnTime: 'Travail rendu à temps!',
    streakContinued: 'Série maintenue!',
    screenTimeWarning: 'Rappel temps d\'écran',
    screenTimeMsg: 'Vous étudiez depuis 45 minutes. Prenez une courte pause!',
    takePause: 'Faire une pause',
    todayStudied: '{minutes}/{goal} min étudiés aujourd\'hui',
  },
  dictation: {
    title: 'Exercice de dictée',
    enterNotes: 'Entrez vos notes',
    notesPlaceholder: 'Collez vos notes de cours ici...',
    summarize: 'Résumer',
    summaryTitle: 'Résumé généré',
    startDictation: 'Commencer la dictée',
    accuracy: 'Précision',
    wpm: 'MPM',
    results: 'Résultats',
    tryAgain: 'Réessayer',
    backToCourse: 'Retour aux cours',
    dyslexiaMode: 'Mode dyslexie actif',
  },
  game: {
    title: 'Jeu de fiches',
    flip: 'Retourner',
    correct: 'Correct',
    wrong: 'Incorrect',
    score: 'Score: {score}',
    timeLeft: '{time}s restant',
    gameOver: 'Fin du jeu!',
    playAgain: 'Rejouer',
    lobbyTitle: 'Salle de jeu',
    generateCode: 'Générer un code',
    joinCode: 'Rejoindre avec un code',
    startGame: 'Démarrer le jeu',
    waitingPlayers: 'En attente de joueurs...',
    shareUrl: 'Partager cette URL',
    editCards: 'Modifier les fiches',
    addCard: 'Ajouter une fiche',
    cardFront: 'Recto (Question)',
    cardBack: 'Verso (Réponse)',
    deleteCard: 'Supprimer la fiche',
  },
  teacher: {
    title: 'Tableau de bord enseignant',
    teacherMode: 'Mode enseignant',
    teacherModeDesc: 'Activez pour accéder aux outils de création de contenu.',
    uploadTitle: 'Importer un plan de cours',
    uploadDesc: 'Collez votre plan de cours pour créer automatiquement un cours.',
    pasteContent: 'Coller le contenu',
    contentPlaceholder: 'Collez votre plan de cours ici...',
    importCourse: 'Créer le cours',
    classCode: 'Code de classe',
    createClass: 'Générer un code de classe',
    pushDeckTitle: 'Partager un jeu de fiches',
  },
  apps: {
    title: 'Applications recommandées',
    subtitle: 'Boostez votre productivité avec ces outils étudiants sélectionnés.',
    openApp: 'Ouvrir',
  },
  smart: {
    suggestionTitle: '💡 Suggestion d\'étude',
    examIn: '{title} est dans {days} jour(s). Révisez {course} maintenant.',
    lastScore: 'Dernier score: {score}%',
    timeCommit: '~{minutes} min',
    openCourse: 'Ouvrir le cours',
    noSuggestion: 'Tout est à jour!',
    tonightTitle: '🌙 Recommandation du soir',
    loading: 'Chargement de la recommandation...',
    overloaded: 'Vous avez 3+ échéances cette semaine. Répartissez votre charge de travail.',
    spreadWork: 'Voir l\'horaire',
  },
  integrations: {
    title: 'Intégration calendrier',
    exportCalendar: 'Exporter vers le calendrier',
    exportDesc: 'Téléchargez vos échéances en fichier .ics pour les importer dans votre calendrier.',
    downloadIcs: 'Télécharger .ics',
    openGoogleCal: 'Ouvrir Google Agenda',
  },
  courseDetail: {
    materials: 'Matériel de cours',
    tabDocuments: 'Documents',
    tabNotes: 'Notes',
    tabVideos: 'Vidéos',
    tabQuizzes: 'Quiz',
    tabFlashcards: 'Fiches',
    addMaterial: 'Ajouter du matériel',
    resyncOmnivox: 'Re-sync Omnivox',
    generateFlashcards: 'Générer avec l\'IA',
    howMany: 'Combien de fiches?',
    generating: 'Génération...',
    saveAsDeck: 'Enregistrer le jeu',
    noDocuments: 'Aucun document.',
    noNotes: 'Aucune note.',
    noVideos: 'Aucune vidéo.',
    noQuizzes: 'Aucun quiz.',
    noFlashcards: 'Aucun jeu de fiches.',
    generatedCards: '{count} fiches générées!',
    cardsGenerated: 'fiches générées',
    overview: 'Aperçu',
    description: 'Description',
    addTitle: 'Titre',
    addType: 'Type',
    addDesc: 'Description',
  },
  pomodoro: {
    title: 'Minuteur Pomodoro', work: 'Concentration', shortBreak: 'Pause courte', longBreak: 'Pause longue',
    start: 'Démarrer', pause: 'Pause', reset: 'Réinitialiser', skip: 'Passer',
    sessionComplete: 'Session terminée! +{xp} XP', selectCourse: 'Choisir un cours', noCourse: 'Aucun cours',
    sessionsToday: '{count} sessions aujourd\'hui', totalFocus: '{minutes} min de concentration',
  },
  quiz: {
    generateQuiz: 'Générer un quiz', generating: 'Génération...', questionOf: 'Question {current}/{total}',
    results: 'Résultats du quiz', score: '{score}/{total}', correct: 'Correct!', incorrect: 'Incorrect',
    trueLabel: 'Vrai', falseLabel: 'Faux', history: 'Historique des quiz', noHistory: 'Aucun quiz complété.',
  },
  stats: {
    title: 'Statistiques d\'étude', subtitle: 'Suivez vos habitudes et votre progression.',
    studyTime: 'Temps d\'étude', streakCalendar: 'Calendrier de série', topCourses: 'Cours les plus étudiés',
    totalSessions: 'Sessions totales', avgSession: 'Session moyenne',
    thisWeek: 'Cette semaine', noData: 'Pas encore de données. Lancez une session Pomodoro!',
    minutes: 'min', hours: 'h',
  },
  challenge: {
    title: 'Défi du jour', completed: 'Défi complété! +{xp} XP',
    progress: '{current}/{target}', bonusXP: '+{xp} XP',
  },
  badges: { title: 'Badges de série', locked: 'Verrouillé', unlocked: 'Débloqué' },
  spacedRep: { easy: 'Facile', medium: 'Moyen', hard: 'Difficile', dueToday: '{count} fiches à réviser' },
  records: { title: 'Records personnels', bestStreak: 'Meilleure série', mostXP: 'Plus de XP en un jour', fastestQuiz: 'Meilleur quiz', totalCards: 'Fiches révisées', days: 'jours' },
  pdfExport: { exportPdf: 'Exporter PDF', courseSummary: 'Résumé du cours' },
};

export const dictionaries: Record<Lang, Translations> = { en, fr };
