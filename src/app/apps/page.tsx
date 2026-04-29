'use client';

import { useLanguage } from '@/contexts/LanguageContext';

const APPS = [
  {
    name: 'Forest',
    icon: '🌲',
    description: 'Stay focused and grow virtual trees. Block distracting apps during study sessions.',
    url: 'https://www.forestapp.cc',
    tags: ['focus', 'pomodoro'],
  },
  {
    name: 'Anki',
    icon: '🃏',
    description: 'Spaced repetition flashcard app. The gold standard for memorization.',
    url: 'https://apps.ankiweb.net',
    tags: ['flashcards', 'memory'],
  },
  {
    name: 'Notion',
    icon: '📝',
    description: 'All-in-one workspace for notes, tasks, databases, and collaboration.',
    url: 'https://notion.so',
    tags: ['notes', 'organization'],
  },
  {
    name: 'Quizlet',
    icon: '📚',
    description: 'Study tools including flashcards, tests, and study games.',
    url: 'https://quizlet.com',
    tags: ['flashcards', 'quiz'],
  },
  {
    name: 'GoodNotes',
    icon: '✏️',
    description: 'Digital note-taking and PDF annotation for tablets.',
    url: 'https://www.goodnotes.com',
    tags: ['notes', 'PDF'],
  },
  {
    name: 'Khan Academy',
    icon: '🎓',
    description: 'Free courses and practice exercises in math, science, and more.',
    url: 'https://www.khanacademy.org',
    tags: ['learning', 'videos'],
  },
  {
    name: 'Desmos',
    icon: '📐',
    description: 'Powerful graphing calculator and math exploration tools, free in the browser.',
    url: 'https://www.desmos.com',
    tags: ['math', 'graphs'],
  },
  {
    name: 'Focusmate',
    icon: '👥',
    description: 'Virtual co-working sessions. Work with a partner to stay accountable.',
    url: 'https://www.focusmate.com',
    tags: ['accountability', 'focus'],
  },
];

export default function AppsPage() {
  const { dict } = useLanguage();

  return (
    <>
      <header className="mb-12">
        <h1 className="text-4xl font-extrabold tracking-tight text-on-surface mb-2">{dict.apps.title}</h1>
        <p className="text-on-surface-variant">{dict.apps.subtitle}</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {APPS.map(app => (
          <div
            key={app.name}
            className="bg-surface-container-lowest rounded-xl p-6 shadow-sm hover:-translate-y-0.5 transition-transform flex flex-col"
          >
            <div className="text-4xl mb-4">{app.icon}</div>
            <h3 className="font-bold text-on-surface text-lg mb-2">{app.name}</h3>
            <p className="text-sm text-on-surface-variant flex-1 mb-4">{app.description}</p>
            <div className="flex flex-wrap gap-1 mb-4">
              {app.tags.map(tag => (
                <span key={tag} className="px-2 py-0.5 bg-secondary-container text-on-secondary-container rounded-full text-xs font-medium">
                  {tag}
                </span>
              ))}
            </div>
            <a
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2 bg-primary text-on-primary rounded-md font-semibold text-sm text-center flex items-center justify-center gap-1 hover:opacity-90 active:scale-95"
            >
              <span className="material-symbols-outlined text-sm">open_in_new</span>
              {dict.apps.openApp}
            </a>
          </div>
        ))}
      </div>
    </>
  );
}
