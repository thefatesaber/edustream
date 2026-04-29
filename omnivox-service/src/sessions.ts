import type { Course, ScheduleEvent, Deadline, OmnivoxDocument } from './types';

export type SessionStatus = 'starting' | 'mfa_pending' | 'scraping' | 'complete' | 'error';

export interface OmnivoxSession {
  status: SessionStatus;
  message: string;
  data?: {
    courses: Course[];
    events: ScheduleEvent[];
    deadlines: Deadline[];
    documents: OmnivoxDocument[];
    meta: { courseCount: number; eventCount: number; deadlineCount: number; documentCount: number };
    studentName?: string;
  };
  error?: string;
  created: number;
  mfaScreenshot?: string;
  mfaInput?: string;
}

export const sessions = new Map<string, OmnivoxSession>();

export function cleanupSessions() {
  const cutoff = Date.now() - 15 * 60 * 1000;
  for (const [id, session] of sessions.entries()) {
    if (session.created < cutoff) sessions.delete(id);
  }
}
