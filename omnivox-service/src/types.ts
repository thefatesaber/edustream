// Standalone types — no dependency on the Next.js app

export interface Course {
  id: string;
  name: string;
  category: string;
  description: string;
  nextTopic: string;
  progress: number;
  totalModules: number;
  completedModules: number;
  icon: string;
  color: string;
  iconColor: string;
  badgeColor: string;
  courseCode?: string;
}

export interface ScheduleEvent {
  id: string;
  title: string;
  day: number;
  startHour: number;
  duration: number;
  color: string;
}

export interface Deadline {
  id: string;
  title: string;
  dueDate: string;
  course: string;
  done: boolean;
}

export interface OmnivoxDocument {
  id: string;
  courseCode: string;
  courseName: string;
  section: string;
  title: string;
  url: string;
  localUrl?: string;
  date: string;
  fileSize: string;
  type: 'document' | 'travaux';
}
