'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';

export default function MobileNav() {
  const pathname = usePathname();
  const { dict } = useLanguage();
  const [showMore, setShowMore] = useState(false);

  const mainItems = [
    { href: '/', icon: 'dashboard', label: dict.nav.dashboard },
    { href: '/courses', icon: 'school', label: dict.nav.courses },
    { href: '/schedule', icon: 'calendar_month', label: dict.nav.schedule },
    { href: '/pomodoro', icon: 'timer', label: dict.nav.pomodoro },
  ];

  const moreItems = [
    { href: '/stats', icon: 'bar_chart', label: dict.nav.stats },
    { href: '/social', icon: 'group', label: dict.nav.social },
    { href: '/profile', icon: 'person', label: dict.nav.profile },
    { href: '/documents', icon: 'description', label: 'Documents' },
    { href: '/settings', icon: 'settings', label: dict.nav.settings },
  ];

  const moreIsActive = moreItems.some(i => pathname === i.href);

  return (
    <>
      {/* More menu overlay */}
      {showMore && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setShowMore(false)}>
          <div className="absolute bottom-16 left-2 right-2 bg-surface border border-outline-variant rounded-2xl shadow-xl p-2" onClick={e => e.stopPropagation()}>
            <div className="grid grid-cols-4 gap-1">
              {moreItems.map(item => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setShowMore(false)}
                  className={`flex flex-col items-center gap-1 p-3 rounded-xl ${pathname === item.href ? 'text-primary bg-primary/10' : 'text-on-surface-variant'}`}
                >
                  <span className="material-symbols-outlined text-xl">{item.icon}</span>
                  <span className="text-[10px] font-medium">{item.label}</span>
                </Link>
              ))}
              <a
                href="https://cstj.omnivox.ca/intr/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setShowMore(false)}
                className="flex flex-col items-center gap-1 p-3 rounded-xl text-on-surface-variant"
              >
                <span className="material-symbols-outlined text-xl">open_in_browser</span>
                <span className="text-[10px] font-medium">{dict.nav.omnivox}</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Bottom bar */}
      <div className="fixed bottom-0 left-0 right-0 md:hidden bg-surface/90 backdrop-blur-md z-50 border-t border-outline-variant flex justify-around py-1.5 px-2">
        {mainItems.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors ${pathname === item.href ? 'text-primary' : 'text-on-surface-variant'}`}
          >
            <span className="material-symbols-outlined text-xl">{item.icon}</span>
            <span className="text-[10px] font-medium">{item.label}</span>
          </Link>
        ))}
        <button
          onClick={() => setShowMore(!showMore)}
          className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors ${moreIsActive || showMore ? 'text-primary' : 'text-on-surface-variant'}`}
        >
          <span className="material-symbols-outlined text-xl">{showMore ? 'close' : 'more_horiz'}</span>
          <span className="text-[10px] font-medium">Plus</span>
        </button>
      </div>
    </>
  );
}
