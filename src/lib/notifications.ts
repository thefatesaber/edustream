import type { Diagnostics } from './store';
import type { Lang } from './i18n';

export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  const result = await Notification.requestPermission();
  return result === 'granted';
}

export function sendNotification(title: string, body: string): void {
  if (typeof window !== 'undefined' && Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/favicon.ico' });
  }
}

export function applyDiagnosticTone(text: string, diagnostics: Diagnostics): string {
  if (!diagnostics.anxiety) return text;
  return text
    .replace(/urgent|URGENT/g, 'bientôt')
    .replace(/deadline/gi, 'date prévue')
    .replace(/en retard|overdue/gi, 'à rattraper');
}

export function schedulePomodoroReminder(taskName: string, diagnostics: Diagnostics, lang: Lang): () => void {
  if (!diagnostics.adhd || typeof window === 'undefined' || Notification.permission !== 'granted') return () => {};
  const interval = 25 * 60 * 1000;
  const title = lang === 'fr' ? '⏱ Rappel Pomodoro' : '⏱ Pomodoro Reminder';
  const body = lang === 'fr' ? `Tu travaillais sur : ${taskName}` : `You were working on: ${taskName}`;
  const id = setInterval(() => sendNotification(title, body), interval);
  return () => clearInterval(id);
}

export function checkDeadlineAlerts(
  deadlines: Array<{ title: string; dueDate: string; done: boolean }>,
  diagnostics: Diagnostics,
  lang: Lang
): void {
  if (typeof window === 'undefined' || Notification.permission !== 'granted') return;
  deadlines.filter(d => !d.done).forEach(d => {
    const days = Math.ceil((new Date(d.dueDate).getTime() - Date.now()) / 86400000);
    if (diagnostics.procrastinator && days <= 1) {
      const title = lang === 'fr' ? '🚨 Dernière chance !' : '🚨 Last chance!';
      const body = applyDiagnosticTone(
        lang === 'fr' ? `${d.title} est dû demain.` : `${d.title} is due tomorrow.`,
        diagnostics
      );
      sendNotification(title, body);
    } else if (diagnostics.anxiety && days <= 5 && days > 1) {
      const title = lang === 'fr' ? '📅 Rappel doux' : '📅 Gentle reminder';
      const body = applyDiagnosticTone(
        lang === 'fr' ? `${d.title} dans ${days} jours — tu as le temps.` : `${d.title} in ${days} days — plenty of time.`,
        diagnostics
      );
      sendNotification(title, body);
    }
  });
}
