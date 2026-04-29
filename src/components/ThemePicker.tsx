'use client';

import { useState, useEffect } from 'react';
import { Store } from '@/lib/store';
import type { ThemeId } from '@/lib/themes';
import { themes } from '@/lib/themes';
import { useLanguage } from '@/contexts/LanguageContext';

export default function ThemePicker() {
  const { lang } = useLanguage();
  const [selected, setSelected] = useState<ThemeId>('default');

  useEffect(() => {
    const s = Store.getSettings();
    // Reconstruct which unified theme is active
    const season = s.seasonTheme ?? 'default';
    const color = s.colorTheme ?? 'default';
    // Find exact match first (season themes), then color-only match
    const match = themes.find(t => t.season === season && t.color === color)
      || themes.find(t => t.id === season)
      || themes.find(t => t.color === color)
      || themes[0];
    setSelected(match.id);
  }, []);

  const handleSelect = (id: ThemeId) => {
    setSelected(id);
    const theme = themes.find(t => t.id === id)!;
    Store.updateSettings({ seasonTheme: theme.season, colorTheme: theme.color });
    document.body.dataset.season = theme.season === 'default' ? '' : theme.season;
    document.body.dataset.colorTheme = theme.color === 'default' ? '' : theme.color;
    document.dispatchEvent(new CustomEvent('settings-changed'));
  };

  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
      {themes.map(theme => {
        const active = selected === theme.id;
        return (
          <button
            key={theme.id}
            onClick={() => handleSelect(theme.id)}
            className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl transition-all border-2 ${
              active ? 'border-primary bg-primary-container/30 shadow-sm' : 'border-transparent bg-surface-container-low hover:bg-surface-container-high'
            }`}
          >
            <span className="text-2xl">{theme.emoji}</span>
            <div className="flex gap-0.5">
              {theme.swatches.map((c, i) => (
                <div key={i} className="w-3 h-3 rounded-full border border-black/10" style={{ backgroundColor: c }} />
              ))}
            </div>
            <span className="text-[10px] font-semibold text-on-surface">{lang === 'fr' ? theme.nameFr : theme.nameEn}</span>
          </button>
        );
      })}
    </div>
  );
}
