import {
  ActivityItem,
  ExamRecord,
  ExamReminderRecord,
  ExamResultRecord,
  NotificationItem,
  PortalPreferences,
  ProfileEditableDetails,
  QuestionRecord,
  StudentRecord,
  SubjectSyllabusRecord,
  SupportTicketRecord,
  TopicRecord,
} from '../types/exam';

/**
 * LocalStorage persistence helpers for the frontend-only demo phase.
 * Ready to be replaced with Flask + MySQL REST API endpoints:
 *   - GET/POST/PUT/DELETE /api/syllabi
 *   - GET/POST/PUT/DELETE /api/topics
 *   - GET/POST/PUT/DELETE /api/support-tickets
 *   - GET/POST/DELETE     /api/reminders
 *   - GET/POST/PUT/DELETE /api/exams
 *   - GET/POST/PUT/DELETE /api/questions
 *   - GET/POST            /api/results
 */

export const STORAGE_KEYS = {
  reminders: 'oes_exam_reminders_v2',
  results: 'oes_exam_results_v2',
  exams: 'oes_exams_v2',
  questions: 'oes_questions_v2',
  students: 'oes_students_v2',
  activities: 'oes_activities_v2',
  syllabi: 'oes_syllabi_v2',
  topics: 'oes_topics_v2',
  tickets: 'oes_support_tickets_v2',
  preferences: 'oes_preferences_v2',
  notifications: 'oes_notifications_v2',
  studentProfile: 'oes_student_profile_v2',
  adminProfile: 'oes_admin_profile_v2',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function loadReminders(): Record<string, ExamReminderRecord> {
  return readJson<Record<string, ExamReminderRecord>>(STORAGE_KEYS.reminders, {});
}

export function saveReminders(
  reminders: Record<string, ExamReminderRecord>
): void {
  writeJson(STORAGE_KEYS.reminders, reminders);
}

export function loadStoredResults(
  fallback: ExamResultRecord[]
): ExamResultRecord[] {
  const data = readJson<ExamResultRecord[] | null>(STORAGE_KEYS.results, null);
  return Array.isArray(data) && data.length > 0 ? data : fallback;
}

export function saveStoredResults(results: ExamResultRecord[]): void {
  writeJson(STORAGE_KEYS.results, results);
}

export function loadStoredExams(fallback: ExamRecord[]): ExamRecord[] {
  const data = readJson<ExamRecord[] | null>(STORAGE_KEYS.exams, null);
  return Array.isArray(data) && data.length > 0 ? data : fallback;
}

export function saveStoredExams(exams: ExamRecord[]): void {
  writeJson(STORAGE_KEYS.exams, exams);
}

export function loadStoredQuestions(
  fallback: QuestionRecord[]
): QuestionRecord[] {
  const data = readJson<QuestionRecord[] | null>(STORAGE_KEYS.questions, null);
  return Array.isArray(data) && data.length > 0 ? data : fallback;
}

export function saveStoredQuestions(questions: QuestionRecord[]): void {
  writeJson(STORAGE_KEYS.questions, questions);
}

export function loadStoredStudents(fallback: StudentRecord[]): StudentRecord[] {
  const data = readJson<StudentRecord[] | null>(STORAGE_KEYS.students, null);
  return Array.isArray(data) && data.length > 0 ? data : fallback;
}

export function saveStoredStudents(students: StudentRecord[]): void {
  writeJson(STORAGE_KEYS.students, students);
}

export function loadStoredActivities(fallback: ActivityItem[]): ActivityItem[] {
  const data = readJson<ActivityItem[] | null>(STORAGE_KEYS.activities, null);
  return Array.isArray(data) && data.length > 0 ? data : fallback;
}

export function saveStoredActivities(activities: ActivityItem[]): void {
  writeJson(STORAGE_KEYS.activities, activities);
}

export function loadStoredSyllabi(
  fallback: SubjectSyllabusRecord[]
): SubjectSyllabusRecord[] {
  const data = readJson<SubjectSyllabusRecord[] | null>(
    STORAGE_KEYS.syllabi,
    null
  );
  return Array.isArray(data) ? data : fallback;
}

export function saveStoredSyllabi(syllabi: SubjectSyllabusRecord[]): void {
  writeJson(STORAGE_KEYS.syllabi, syllabi);
}

export function loadStoredTopics(fallback: TopicRecord[]): TopicRecord[] {
  const data = readJson<TopicRecord[] | null>(STORAGE_KEYS.topics, null);
  return Array.isArray(data) ? data : fallback;
}

export function saveStoredTopics(topics: TopicRecord[]): void {
  writeJson(STORAGE_KEYS.topics, topics);
}

export function loadStoredTickets(
  fallback: SupportTicketRecord[]
): SupportTicketRecord[] {
  const data = readJson<SupportTicketRecord[] | null>(
    STORAGE_KEYS.tickets,
    null
  );
  return Array.isArray(data) ? data : fallback;
}

export function saveStoredTickets(tickets: SupportTicketRecord[]): void {
  writeJson(STORAGE_KEYS.tickets, tickets);
}

export function loadStoredPreferences(
  fallback: PortalPreferences
): PortalPreferences {
  const data = readJson<Partial<PortalPreferences> | null>(
    STORAGE_KEYS.preferences,
    null
  );
  if (!data || typeof data !== 'object') return fallback;
  return { ...fallback, ...data };
}

export function saveStoredPreferences(preferences: PortalPreferences): void {
  writeJson(STORAGE_KEYS.preferences, preferences);
}

export function loadStoredNotifications(
  fallback: NotificationItem[]
): NotificationItem[] {
  const data = readJson<NotificationItem[] | null>(
    STORAGE_KEYS.notifications,
    null
  );
  return Array.isArray(data) ? data : fallback;
}

export function saveStoredNotifications(
  notifications: NotificationItem[]
): void {
  writeJson(STORAGE_KEYS.notifications, notifications);
}

export function loadStoredProfile(
  role: 'student' | 'admin',
  fallback: ProfileEditableDetails
): ProfileEditableDetails {
  const key =
    role === 'student' ? STORAGE_KEYS.studentProfile : STORAGE_KEYS.adminProfile;
  const data = readJson<Partial<ProfileEditableDetails> | null>(key, null);
  if (!data || typeof data !== 'object') return fallback;
  return { ...fallback, ...data };
}

export function saveStoredProfile(
  role: 'student' | 'admin',
  profile: ProfileEditableDetails
): void {
  const key =
    role === 'student' ? STORAGE_KEYS.studentProfile : STORAGE_KEYS.adminProfile;
  writeJson(key, profile);
}

export function clearAllDemoStorage(): void {
  try {
    Object.values(STORAGE_KEYS).forEach((key) => {
      window.localStorage.removeItem(key);
    });
  } catch {
    // Ignore storage errors
  }
}
