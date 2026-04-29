'use client';

import { useState, useEffect } from 'react';
import { Store } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRouter } from 'next/navigation';

interface Suggestion {
  message: string;
  courseId?: string;
  type: 'exam' | 'overload' | 'ok';
}

export default function SmartSuggestionCard() {
  const { dict, t } = useLanguage();
  const router = useRouter();
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);

  useEffect(() => {
    const deadlines = Store.getDeadlines().filter(d => !d.done);
    const courses = Store.getCourses();

    // Rule 1: exam soon + low progress
    const examSoon = deadlines.find(d => {
      const days = Math.ceil((new Date(d.dueDate).getTime() - Date.now()) / 86400000);
      if (days > 5 || days < 0) return false;
      const course = courses.find(c => d.course.includes(c.name) || c.name.includes(d.course));
      return course && course.progress < 70;
    });

    if (examSoon) {
      const course = courses.find(c => examSoon.course.includes(c.name) || c.name.includes(examSoon.course));
      const days = Math.ceil((new Date(examSoon.dueDate).getTime() - Date.now()) / 86400000);
      setSuggestion({
        message: t(dict.smart.examIn, { title: examSoon.title, days, course: course?.name ?? '' }),
        courseId: course?.id,
        type: 'exam',
      });
      return;
    }

    // Rule 2: overload
    const next7 = deadlines.filter(d => {
      const days = Math.ceil((new Date(d.dueDate).getTime() - Date.now()) / 86400000);
      return days >= 0 && days <= 7;
    });
    if (next7.length >= 3) {
      setSuggestion({ message: dict.smart.overloaded, type: 'overload' });
      return;
    }

    setSuggestion(null);
  }, [dict, t]);

  if (!suggestion) return null;

  return (
    <div className="col-span-12 bg-primary-container/20 border border-primary/20 rounded-xl p-5 flex items-start gap-4">
      <span className="material-symbols-outlined text-primary text-2xl mt-0.5">lightbulb</span>
      <div className="flex-1">
        <p className="font-semibold text-on-surface">{dict.smart.suggestionTitle}</p>
        <p className="text-sm text-on-surface-variant mt-1">{suggestion.message}</p>
      </div>
      {suggestion.courseId && (
        <button
          onClick={() => router.push('/courses')}
          className="px-3 py-1.5 bg-primary text-on-primary rounded-md text-sm font-semibold whitespace-nowrap"
        >
          {dict.smart.openCourse}
        </button>
      )}
    </div>
  );
}
