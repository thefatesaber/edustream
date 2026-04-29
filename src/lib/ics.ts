import type { Deadline } from './store';

export function generateICS(deadlines: Deadline[]): string {
  const events = deadlines.map(d => {
    const date = d.dueDate.replace(/-/g, '');
    return [
      'BEGIN:VEVENT',
      `DTSTART;VALUE=DATE:${date}`,
      `SUMMARY:${d.title}`,
      `DESCRIPTION:${d.course}`,
      `UID:edustream-${d.id}@edustream`,
      'END:VEVENT',
    ].join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EtudIrA//EtudIrA 1.0//EN', ...events, 'END:VCALENDAR'].join('\r\n');
}

export function downloadICS(deadlines: Deadline[]): void {
  const content = generateICS(deadlines);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'edustream-deadlines.ics';
  a.click();
  URL.revokeObjectURL(url);
}

export function getGoogleCalendarURL(deadline: Deadline): string {
  const start = deadline.dueDate.replace(/-/g, '');
  return `https://calendar.google.com/calendar/r/eventedit?text=${encodeURIComponent(deadline.title)}&dates=${start}/${start}&details=${encodeURIComponent(deadline.course)}`;
}
