'use client';

import { useState, useEffect, useCallback } from 'react';
import { Store } from '@/lib/store';
import type { UserProgress, DailyGoal, Achievement, Companion, StreakBadge, PersonalRecords } from '@/lib/store';
import XPBar from '@/components/XPBar';
import CompanionWidget from '@/components/CompanionWidget';
import { useLanguage } from '@/contexts/LanguageContext';

type Tab = 'profile' | 'achievements' | 'companion';

export default function ProfilePage() {
  const { dict, t, lang } = useLanguage();
  const [tab, setTab] = useState<Tab>('profile');
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);
  const [dailyGoal, setDailyGoal] = useState<DailyGoal | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [companion, setCompanion] = useState<Companion | null>(null);
  const [avatar, setAvatar] = useState('');
  const [userName, setUserName] = useState('');
  const [skinMsg, setSkinMsg] = useState('');
  const [badges, setBadges] = useState<StreakBadge[]>([]);
  const [records, setRecords] = useState<PersonalRecords | null>(null);

  const load = useCallback(() => {
    setUserProgress(Store.getUserProgress());
    setDailyGoal(Store.getDailyGoal());
    setAchievements(Store.getAchievements());
    setCompanion(Store.getCompanion());
    const s = Store.getSettings();
    setAvatar(s.avatar ?? '');
    setUserName(s.userName);
    setBadges(Store.getStreakBadges());
    setRecords(Store.getPersonalRecords());
    Store.updatePersonalRecords();
  }, []);

  useEffect(() => { load(); }, [load]);

  const applySkin = (achId: string) => {
    Store.updateCompanion({ skinId: achId });
    setCompanion(Store.getCompanion());
    setSkinMsg(dict.profile.skinApplied);
    setTimeout(() => setSkinMsg(''), 2000);
  };

  const selectCompanion = (type: 'cat' | 'plant' | 'dog') => {
    Store.updateCompanion({ type });
    setCompanion(Store.getCompanion());
  };

  const courses = Store.getCourses();
  const avgProgress = courses.length > 0
    ? Math.round(courses.reduce((sum, c) => sum + c.progress, 0) / courses.length)
    : 0;
  const goalMinutes = Store.getSettings().studyGoal * 60;
  const initials = userName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  const tabs: { id: Tab; label: string }[] = [
    { id: 'profile', label: dict.profile.tabProfile },
    { id: 'achievements', label: dict.profile.tabAchievements },
    { id: 'companion', label: dict.profile.tabCompanion },
  ];

  return (
    <>
      <header className="mb-8">
        <h1 className="text-4xl font-extrabold tracking-tight text-on-surface mb-2">{dict.profile.title}</h1>
        <p className="text-on-surface-variant">{dict.profile.subtitle}</p>
      </header>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 border-b border-outline-variant overflow-x-auto pb-px">
        {tabs.map(tb => (
          <button
            key={tb.id}
            onClick={() => setTab(tb.id)}
            className={`px-4 py-2 font-semibold text-sm transition-all border-b-2 -mb-px ${
              tab === tb.id
                ? 'border-primary text-primary'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {tab === 'profile' && (
        <div className="space-y-6">
          <div className="flex items-center gap-4 bg-surface-container-lowest p-6 rounded-xl shadow-sm">
            <div className="w-20 h-20 rounded-full bg-linear-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-2xl font-bold overflow-hidden flex-shrink-0">
              {avatar ? <span className="text-4xl">{avatar}</span> : (initials || '?')}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-on-surface">{userName || 'Student'}</h2>
              {userProgress && (
                <p className="text-sm text-on-surface-variant mt-1">
                  {dict.profile.level} {Math.floor(userProgress.xp / 100) + 1} · {userProgress.xp} {dict.profile.xp}
                </p>
              )}
            </div>
          </div>

          {userProgress && dailyGoal && (
            <XPBar
              xp={userProgress.xp}
              streak={userProgress.streak}
              dailyMinutes={dailyGoal.minutesStudied}
              goalMinutes={goalMinutes}
            />
          )}

          {companion && (
            <CompanionWidget
              companion={companion}
              avgProgress={avgProgress}
              dailyGoalMet={dailyGoal?.goalMetAt !== null}
            />
          )}

          {/* Streak Badges */}
          <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm">
            <h3 className="font-bold text-on-surface mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">military_tech</span>
              {dict.badges.title}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {badges.map(b => {
                const unlocked = b.unlockedAt !== null;
                return (
                  <div key={b.id} className={`flex flex-col items-center gap-1.5 p-3 rounded-xl text-center transition-all ${unlocked ? 'bg-primary-container/20' : 'bg-surface-container-low opacity-50'}`}>
                    <span className={`material-symbols-outlined text-3xl ${unlocked ? 'text-primary' : 'text-outline'}`} style={unlocked ? { fontVariationSettings: "'FILL' 1" } : undefined}>{b.icon}</span>
                    <span className="text-xs font-bold text-on-surface">{lang === 'fr' ? b.nameFr : b.name}</span>
                    <span className="text-[10px] text-on-surface-variant">{b.milestone} {dict.records.days}</span>
                    {unlocked && <span className="text-[10px] text-primary font-medium">{dict.badges.unlocked}</span>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Personal Records */}
          {records && (
            <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm">
              <h3 className="font-bold text-on-surface mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">emoji_events</span>
                {dict.records.title}
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-surface-container-low rounded-xl">
                  <span className="material-symbols-outlined text-2xl text-orange-500">local_fire_department</span>
                  <p className="text-xl font-bold text-on-surface mt-1">{records.bestStreak}</p>
                  <p className="text-[10px] text-on-surface-variant">{dict.records.bestStreak}</p>
                </div>
                <div className="text-center p-3 bg-surface-container-low rounded-xl">
                  <span className="material-symbols-outlined text-2xl text-amber-500">star</span>
                  <p className="text-xl font-bold text-on-surface mt-1">{records.mostXPInOneDay.amount}</p>
                  <p className="text-[10px] text-on-surface-variant">{dict.records.mostXP}</p>
                </div>
                <div className="text-center p-3 bg-surface-container-low rounded-xl">
                  <span className="material-symbols-outlined text-2xl text-green-500">quiz</span>
                  <p className="text-xl font-bold text-on-surface mt-1">{records.fastestQuiz ? `${records.fastestQuiz.score}` : '—'}</p>
                  <p className="text-[10px] text-on-surface-variant">{dict.records.fastestQuiz}</p>
                </div>
                <div className="text-center p-3 bg-surface-container-low rounded-xl">
                  <span className="material-symbols-outlined text-2xl text-purple-500">style</span>
                  <p className="text-xl font-bold text-on-surface mt-1">{records.totalFlashcardsReviewed}</p>
                  <p className="text-[10px] text-on-surface-variant">{dict.records.totalCards}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Achievements Tab */}
      {tab === 'achievements' && (
        <div>
          {skinMsg && (
            <div className="mb-4 px-4 py-2 bg-primary-container text-on-primary-container rounded-lg text-sm font-medium">
              {skinMsg}
            </div>
          )}
          {achievements.length === 0 ? (
            <div className="text-center py-20">
              <span className="material-symbols-outlined text-6xl text-outline mb-4">emoji_events</span>
              <p className="text-on-surface-variant">{dict.profile.noAchievements}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {achievements.map(ach => {
                const course = courses.find(c => c.id === ach.courseId);
                return (
                  <div key={ach.id} className={`bg-surface-container-lowest rounded-xl p-5 shadow-sm flex flex-col gap-3`}>
                    <div className={`w-16 h-16 rounded-xl bg-linear-to-br ${course?.color || 'from-slate-100 to-slate-200'} flex items-center justify-center`}>
                      <span
                        className={`material-symbols-outlined ${course?.iconColor || 'text-slate-600'} text-4xl`}
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        {ach.medalIcon}
                      </span>
                    </div>
                    <div>
                      <p className="font-bold text-on-surface text-sm">{ach.courseName}</p>
                      <p className="text-xs text-on-surface-variant capitalize">{ach.type.replace(/_/g, ' ')}</p>
                      <p className="text-xs text-on-surface-variant mt-1">
                        {t(dict.profile.earnedOn, { date: new Date(ach.earnedAt).toLocaleDateString() })}
                      </p>
                    </div>
                    <button
                      onClick={() => applySkin(ach.id)}
                      className="text-xs text-primary font-semibold hover:underline self-start"
                    >
                      {dict.profile.applySkin}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Companion Tab */}
      {tab === 'companion' && companion && (
        <div className="space-y-6">
          <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm">
            <h3 className="font-bold text-on-surface mb-4">{dict.profile.companionTitle}</h3>
            <div className="flex gap-4">
              {(['cat', 'dog', 'plant'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => selectCompanion(type)}
                  className={`flex-1 py-4 rounded-xl font-semibold text-sm transition-all ${
                    companion.type === type
                      ? 'bg-primary-container text-on-primary-container'
                      : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest'
                  }`}
                >
                  {type === 'cat' ? `🐱 ${dict.profile.companionCat}` : type === 'dog' ? `🐶 ${dict.profile.companionDog}` : `🌱 ${dict.profile.companionPlant}`}
                </button>
              ))}
            </div>
          </div>
          <CompanionWidget
            companion={companion}
            avgProgress={avgProgress}
            dailyGoalMet={dailyGoal?.goalMetAt !== null}
          />
        </div>
      )}
    </>
  );
}
