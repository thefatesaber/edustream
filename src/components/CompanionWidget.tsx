'use client';

import { useLanguage } from '@/contexts/LanguageContext';
import type { Companion } from '@/lib/store';

const CAT_STATES = ['😴', '🐱', '😸', '😻', '🦁'];
const PLANT_STATES = ['🌱', '🌿', '🌻', '🌸', '🌺'];
const DOG_STATES = ['🐶', '🐕', '🦮', '🐕‍🦺', '🐺'];

function getEmoji(type: 'cat' | 'plant' | 'dog', progress: number): string {
  const level = progress >= 100 ? 4 : progress >= 75 ? 3 : progress >= 50 ? 2 : progress >= 25 ? 1 : 0;
  if (type === 'cat') return CAT_STATES[level];
  if (type === 'dog') return DOG_STATES[level];
  return PLANT_STATES[level];
}

const nameMap = { cat: 'companionCat', plant: 'companionPlant', dog: 'companionDog' } as const;

export default function CompanionWidget({ companion, avgProgress, dailyGoalMet }: {
  companion: Companion;
  avgProgress: number;
  dailyGoalMet: boolean;
}) {
  const { dict } = useLanguage();
  const emoji = getEmoji(companion.type, avgProgress);
  const accessory = companion.type === 'cat'
    ? (dailyGoalMet ? '🍲' : '🥣')
    : companion.type === 'dog'
      ? (dailyGoalMet ? '🦴' : '🥎')
      : (dailyGoalMet ? '💧' : '🪴');

  return (
    <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex items-center gap-4">
      <div className={`text-5xl select-none ${dailyGoalMet ? 'companion-bounce' : ''}`}>
        {emoji}
      </div>
      <div>
        <p className="font-bold text-on-surface text-sm">
          {dict.profile[nameMap[companion.type]]}
        </p>
        <p className="text-2xl mt-1">{accessory}</p>
      </div>
    </div>
  );
}
