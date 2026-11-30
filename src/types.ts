export type PlanMode = 'week' | 'day' | 'session';
export type SessionSlot = 'morning' | 'afternoon' | 'evening' | 'all';
export type StudySessionSlot = 'morning' | 'afternoon' | 'evening';
export type ThemeMode = 'light' | 'dark';
export type ActiveTab = 'overview' | 'planner' | 'todos' | 'study' | 'review';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  motto: string;
  avatarData: string;
  studyBackdrop: string;
  focusDefaultMinutes: number;
  breakLimitMinutes: number;
  themeMode: ThemeMode;
  customReminders: string[];
  youtubePresets: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DisciplinePlan {
  id: string;
  ownerId: string;
  title: string;
  mode: PlanMode;
  sessionSlot: SessionSlot;
  dateKey: string;
  targetMinutes: number;
  completed: boolean;
  reminderTime: string;
  note: string;
  reflectionNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EvidenceTodo {
  id: string;
  ownerId: string;
  title: string;
  focusMinutes: number;
  dateKey: string;
  completed: boolean;
  evidenceImage: string;
  completedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FocusSession {
  id: string;
  ownerId: string;
  dateKey: string;
  sessionSlot: StudySessionSlot;
  minutes: number;
  overtimeBreaks: number;
  note: string;
  createdAt?: unknown;
}

export interface DailyReview {
  id: string;
  ownerId: string;
  dateKey: string;
  rating: number;
  summary: string;
  lessonLearned: string;
  tomorrowFocus: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserModeration {
  userId: string;
  status: 'active' | 'suspended';
  reason: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface SiteConfig {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  announcement: string;
  announcementType: 'info' | 'warning';
  allowGuestDemo: boolean;
  updatedBy: string;
  updatedAt?: unknown;
}

