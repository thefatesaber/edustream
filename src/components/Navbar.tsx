'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Store } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';

export default function Navbar() {
  const pathname = usePathname();
  const [initials, setInitials] = useState('');
  const [avatar, setAvatar] = useState('');
  const [teacherMode, setTeacherMode] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const { lang, setLang, dict } = useLanguage();

  useEffect(() => {
    const s = Store.getSettings();
    const name = s.userName;
    setInitials(name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase());
    setAvatar(s.avatar ?? '');
    setTeacherMode(s.teacherMode ?? false);
    setDarkMode(s.darkMode ?? false);
  }, [pathname]);

  const toggleDark = () => {
    const newVal = !darkMode;
    setDarkMode(newVal);
    Store.updateSettings({ darkMode: newVal });
    document.body.dataset.theme = newVal ? 'dark' : 'light';
  };

  const links = [
    { href: '/', label: dict.nav.dashboard },
    { href: '/courses', label: dict.nav.courses },
    { href: '/pomodoro', label: dict.nav.pomodoro },
    { href: '/schedule', label: dict.nav.schedule },
    { href: '/stats', label: dict.nav.stats },
    { href: '/apps', label: dict.nav.apps },
    { href: '/social', label: dict.nav.social },
    ...(teacherMode ? [{ href: '/teacher', label: dict.nav.teacher }] : []),
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 flex justify-between items-center px-6 py-3 bg-surface/80 backdrop-blur-md z-[999] shadow-[0px_20px_40px_rgba(25,28,29,0.05)] font-[family-name:var(--font-headline)] tracking-tight">
      <div className="flex items-center gap-8">
        <div className="flex items-center gap-2">
          <Link href="/" className="text-xl font-bold text-primary">EtudIrA</Link>
          {teacherMode && (
            <span className="px-2 py-0.5 bg-tertiary text-on-tertiary text-xs font-bold rounded-full">TEACHER</span>
          )}
        </div>
        <div className="hidden md:flex gap-6 items-center">
          {links.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className={`px-2 py-1 transition-colors ${
                (pathname === link.href || (link.href !== '/' && pathname.startsWith(link.href)))
                  ? 'text-primary font-bold border-b-2 border-primary'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <a
            href="https://cstj.omnivox.ca/intr/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-2 py-1 transition-colors text-on-surface-variant hover:text-primary flex items-center gap-1"
          >
            {dict.nav.omnivox}
            <span className="material-symbols-outlined text-sm">open_in_new</span>
          </a>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="relative hidden lg:block">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-sm">search</span>
          <input className="pl-10 pr-4 py-2 bg-surface-container-low border-none rounded-lg text-sm focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest transition-all w-56" placeholder={dict.common.search} type="text" />
        </div>
        {/* Dark mode toggle */}
        <button
          onClick={toggleDark}
          className="p-2 rounded-md hover:bg-surface-container-high transition-colors"
          aria-label="Toggle dark mode"
        >
          <span className="material-symbols-outlined text-on-surface-variant text-xl">
            {darkMode ? 'light_mode' : 'dark_mode'}
          </span>
        </button>
        {/* Language toggle */}
        <button
          onClick={() => setLang(lang === 'en' ? 'fr' : 'en')}
          className="px-2.5 py-1 rounded-md text-xs font-bold border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary transition-colors"
          aria-label="Toggle language"
        >
          {lang === 'en' ? 'FR' : 'EN'}
        </button>
        <div className="relative">
          <span className="material-symbols-outlined text-on-surface-variant p-2 hover:bg-surface-container-high rounded-md transition-all cursor-pointer">notifications</span>
          <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full"></span>
        </div>
        <Link href="/settings">
          <span className="material-symbols-outlined text-on-surface-variant p-2 hover:bg-surface-container-high rounded-md transition-all cursor-pointer">settings</span>
        </Link>
        <Link href="/profile" className="w-8 h-8 rounded-full bg-linear-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xs font-bold overflow-hidden">
          {avatar ? <span className="text-lg leading-none">{avatar}</span> : (initials || '?')}
        </Link>
      </div>
    </nav>
  );
}
