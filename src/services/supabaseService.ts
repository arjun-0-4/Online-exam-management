import { supabase } from '../lib/supabase';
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
 * Supabase Postgres data layer for Online Examination System.
 * Project: arjun-0-4's Project (ghglncvdjgqxsvobpzra)
 *
 * Every mutation fails gracefully without crashing the UI, keeping local
 * React state + localStorage responsive even if offline.
 */

export interface HydratedPortalData {
  students: StudentRecord[] | null;
  exams: ExamRecord[] | null;
  questions: QuestionRecord[] | null;
  results: ExamResultRecord[] | null;
  syllabi: SubjectSyllabusRecord[] | null;
  topics: TopicRecord[] | null;
  tickets: SupportTicketRecord[] | null;
  reminders: Record<string, ExamReminderRecord> | null;
  activities: ActivityItem[] | null;
  notifications: NotificationItem[] | null;
  preferences: PortalPreferences | null;
}

// ---------------------------------------------------------------------------
// Row Mappers (snake_case DB <-> camelCase TS)
// ---------------------------------------------------------------------------

const toStudent = (r: Record<string, unknown>): StudentRecord => ({
  id: String(r.id),
  name: String(r.name),
  email: String(r.email),
  department: String(r.department),
  year: (r.year as StudentRecord['year']) ?? 'II Year',
  semester: String(r.semester ?? 'Semester IV'),
  examsTaken: Number(r.exams_taken ?? 0),
  avgScore: Number(r.avg_score ?? 0),
  status: (r.status as StudentRecord['status']) ?? 'Active',
});

const fromStudent = (s: StudentRecord) => ({
  id: s.id,
  name: s.name,
  email: s.email,
  department: s.department,
  year: s.year,
  semester: s.semester,
  exams_taken: s.examsTaken,
  avg_score: s.avgScore,
  status: s.status,
  updated_at: new Date().toISOString(),
});

const toSyllabus = (r: Record<string, unknown>): SubjectSyllabusRecord => ({
  id: String(r.id),
  code: String(r.code),
  name: String(r.name),
  course: r.course ? String(r.course) : 'B.Tech AI & DS',
  department: String(r.department),
  year: String(r.year ?? 'II Year'),
  semester: String(r.semester ?? 'Semester IV'),
  description: r.description ? String(r.description) : '',
  status: (r.status as SubjectSyllabusRecord['status']) ?? 'Published',
  updatedAt: String(r.updated_at ?? ''),
  syllabusText: String(r.syllabus_text ?? ''),
  syllabusFileName: r.syllabus_file_name
    ? String(r.syllabus_file_name)
    : undefined,
  units: Array.isArray(r.units) ? r.units : [],
});

const fromSyllabus = (s: SubjectSyllabusRecord) => ({
  id: s.id,
  code: s.code,
  name: s.name,
  course: s.course ?? 'B.Tech AI & DS',
  department: s.department,
  year: s.year,
  semester: s.semester,
  description: s.description ?? '',
  status: s.status,
  updated_at: s.updatedAt,
  syllabus_text: s.syllabusText,
  syllabus_file_name: s.syllabusFileName ?? null,
  units: s.units ?? [],
});

const toTopic = (r: Record<string, unknown>): TopicRecord => ({
  id: String(r.id),
  syllabusId: r.syllabus_id ? String(r.syllabus_id) : '',
  subject: String(r.subject),
  unit: String(r.unit),
  title: String(r.title),
  description: String(r.description ?? ''),
  subtopics: Array.isArray(r.subtopics) ? (r.subtopics as string[]) : [],
  updatedAt: String(r.updated_at ?? ''),
});

const fromTopic = (t: TopicRecord) => ({
  id: t.id,
  syllabus_id: t.syllabusId || null,
  subject: t.subject,
  unit: t.unit,
  title: t.title,
  description: t.description,
  subtopics: t.subtopics,
  updated_at: t.updatedAt,
});

const toExam = (r: Record<string, unknown>): ExamRecord => ({
  id: String(r.id),
  title: String(r.title),
  code: String(r.code),
  subject: String(r.subject),
  department: String(r.department),
  year: r.year ? String(r.year) : undefined,
  semester: r.semester ? String(r.semester) : undefined,
  durationMinutes: Number(r.duration_minutes ?? 30),
  totalMarks: Number(r.total_marks ?? 20),
  passMarks: Number(r.pass_marks ?? 10),
  scheduledDate: String(r.scheduled_date ?? ''),
  scheduledTime: String(r.scheduled_time ?? ''),
  status: (r.status as ExamRecord['status']) ?? 'Draft',
  description: String(r.description ?? ''),
  instructions: r.instructions ? String(r.instructions) : undefined,
  syllabusText: r.syllabus_text ? String(r.syllabus_text) : undefined,
  syllabusFileName: r.syllabus_file_name
    ? String(r.syllabus_file_name)
    : undefined,
  syllabusTopics: Array.isArray(r.syllabus_topics)
    ? (r.syllabus_topics as ExamRecord['syllabusTopics'])
    : undefined,
  monitoring: r.monitoring
    ? (r.monitoring as ExamRecord['monitoring'])
    : undefined,
});

const fromExam = (e: ExamRecord) => ({
  id: e.id,
  title: e.title,
  code: e.code,
  subject: e.subject,
  department: e.department,
  year: e.year ?? null,
  semester: e.semester ?? null,
  duration_minutes: e.durationMinutes,
  total_marks: e.totalMarks,
  pass_marks: e.passMarks,
  scheduled_date: e.scheduledDate,
  scheduled_time: e.scheduledTime,
  status: e.status,
  description: e.description,
  instructions: e.instructions ?? null,
  syllabus_text: e.syllabusText ?? null,
  syllabus_file_name: e.syllabusFileName ?? null,
  syllabus_topics: e.syllabusTopics ?? null,
  monitoring: e.monitoring ?? null,
  updated_at: new Date().toISOString(),
});

const toQuestion = (r: Record<string, unknown>): QuestionRecord => ({
  id: String(r.id),
  examId: r.exam_id ? String(r.exam_id) : '',
  text: String(r.text),
  type: (r.type as QuestionRecord['type']) ?? 'MCQ',
  options: (Array.isArray(r.options) && r.options.length === 4
    ? r.options
    : ['', '', '', '']) as [string, string, string, string],
  correctIndex: (Number(r.correct_index ?? 0) as 0 | 1 | 2 | 3),
  modelAnswer: r.model_answer ? String(r.model_answer) : undefined,
  explanation: r.explanation ? String(r.explanation) : undefined,
  acceptedAnswers: Array.isArray(r.accepted_answers)
    ? (r.accepted_answers as string[])
    : undefined,
  evaluationPoints: Array.isArray(r.evaluation_points)
    ? (r.evaluation_points as string[])
    : undefined,
  markingScheme: r.marking_scheme ? String(r.marking_scheme) : undefined,
  marks: Number(r.marks ?? 2),
  topic: String(r.topic ?? 'General'),
  topicId: r.topic_id ? String(r.topic_id) : undefined,
  unit: r.unit ? String(r.unit) : undefined,
  difficulty: (r.difficulty as QuestionRecord['difficulty']) ?? 'Medium',
  reviewStatus:
    (r.review_status as QuestionRecord['reviewStatus']) ?? 'Approved',
  source: (r.source as QuestionRecord['source']) ?? 'Manual',
  order: r.order !== null && r.order !== undefined ? Number(r.order) : undefined,
});

const fromQuestion = (q: QuestionRecord) => ({
  id: q.id,
  exam_id: q.examId || null,
  text: q.text,
  type: q.type ?? 'MCQ',
  options: q.options,
  correct_index: q.correctIndex,
  model_answer: q.modelAnswer ?? null,
  explanation: q.explanation ?? null,
  accepted_answers: q.acceptedAnswers ?? null,
  evaluation_points: q.evaluationPoints ?? null,
  marking_scheme: q.markingScheme ?? null,
  marks: q.marks,
  topic: q.topic,
  topic_id: q.topicId ?? null,
  unit: q.unit ?? null,
  difficulty: q.difficulty,
  review_status: q.reviewStatus ?? 'Approved',
  source: q.source ?? 'Manual',
  order: q.order ?? null,
});

const toResult = (r: Record<string, unknown>): ExamResultRecord => ({
  id: String(r.id),
  examId: String(r.exam_id),
  examTitle: String(r.exam_title),
  examCode: String(r.exam_code),
  subject: String(r.subject),
  studentId: String(r.student_id),
  studentName: String(r.student_name),
  submittedAt: String(r.submitted_at),
  publishedAt: r.published_at ? String(r.published_at) : undefined,
  timeTakenMinutes: Number(r.time_taken_minutes ?? 1),
  totalMarks: Number(r.total_marks ?? 0),
  marksObtained: Number(r.marks_obtained ?? 0),
  passMarks: Number(r.pass_marks ?? 0),
  correctCount: Number(r.correct_count ?? 0),
  incorrectCount: Number(r.incorrect_count ?? 0),
  unansweredCount: Number(r.unanswered_count ?? 0),
  totalQuestions: Number(r.total_questions ?? 0),
  percentage: Number(r.percentage ?? 0),
  status: (r.status as ExamResultRecord['status']) ?? 'Passed',
  evaluationStatus:
    (r.evaluation_status as ExamResultRecord['evaluationStatus']) ?? 'Published',
  autoSubmitted: Boolean(r.auto_submitted),
  autoSubmitReason: r.auto_submit_reason
    ? (r.auto_submit_reason as 'timer' | 'violations')
    : undefined,
  violationCount: Number(r.violation_count ?? 0),
  violationLimit:
    r.violation_limit !== null && r.violation_limit !== undefined
      ? Number(r.violation_limit)
      : undefined,
  tabSwitchViolations: Array.isArray(r.tab_switch_violations)
    ? (r.tab_switch_violations as ExamResultRecord['tabSwitchViolations'])
    : [],
  answers: Array.isArray(r.answers)
    ? (r.answers as ExamResultRecord['answers'])
    : [],
});

const fromResult = (res: ExamResultRecord) => ({
  id: res.id,
  exam_id: res.examId,
  exam_title: res.examTitle,
  exam_code: res.examCode,
  subject: res.subject,
  student_id: res.studentId,
  student_name: res.studentName,
  submitted_at: res.submittedAt,
  published_at: res.publishedAt ?? null,
  time_taken_minutes: res.timeTakenMinutes,
  total_marks: res.totalMarks,
  marks_obtained: res.marksObtained,
  pass_marks: res.passMarks,
  correct_count: res.correctCount,
  incorrect_count: res.incorrectCount,
  unanswered_count: res.unansweredCount,
  total_questions: res.totalQuestions,
  percentage: res.percentage,
  status: res.status,
  evaluation_status: res.evaluationStatus ?? 'Published',
  auto_submitted: Boolean(res.autoSubmitted),
  auto_submit_reason: res.autoSubmitReason ?? null,
  violation_count: res.violationCount ?? 0,
  violation_limit: res.violationLimit ?? null,
  tab_switch_violations: res.tabSwitchViolations ?? [],
  answers: res.answers,
});

const toTicket = (r: Record<string, unknown>): SupportTicketRecord => ({
  id: String(r.id),
  requesterId: String(r.requester_id),
  requesterName: String(r.requester_name),
  requesterEmail: String(r.requester_email),
  requesterRole: (r.requester_role as 'student' | 'admin') ?? 'student',
  category: String(r.category),
  subject: String(r.subject),
  description: String(r.description),
  status: (r.status as SupportTicketRecord['status']) ?? 'Open',
  createdAt: String(r.created_at ?? ''),
  updatedAt: String(r.updated_at ?? ''),
  adminNote: r.admin_note ? String(r.admin_note) : undefined,
  isSample: Boolean(r.is_sample),
});

const fromTicket = (t: SupportTicketRecord) => ({
  id: t.id,
  requester_id: t.requesterId,
  requester_name: t.requesterName,
  requester_email: t.requesterEmail,
  requester_role: t.requesterRole,
  category: t.category,
  subject: t.subject,
  description: t.description,
  status: t.status,
  created_at: t.createdAt,
  updated_at: t.updatedAt,
  admin_note: t.adminNote ?? null,
  is_sample: Boolean(t.isSample),
});

const toNotification = (r: Record<string, unknown>): NotificationItem => ({
  id: String(r.id),
  title: String(r.title),
  message: String(r.message),
  timestamp: String(r.timestamp),
  role: (r.role as NotificationItem['role']) ?? 'all',
  read: Boolean(r.read),
  targetPage: r.target_page
    ? (r.target_page as NotificationItem['targetPage'])
    : undefined,
});

const fromNotification = (n: NotificationItem) => ({
  id: n.id,
  title: n.title,
  message: n.message,
  timestamp: n.timestamp,
  role: n.role,
  read: n.read,
  target_page: n.targetPage ?? null,
});

// ---------------------------------------------------------------------------
// Hydration
// ---------------------------------------------------------------------------

export async function loadAllPortalData(): Promise<HydratedPortalData | null> {
  if (!supabase) return null;

  try {
    const [
      studentsRes,
      examsRes,
      questionsRes,
      resultsRes,
      syllabiRes,
      topicsRes,
      ticketsRes,
      remindersRes,
      activitiesRes,
      notificationsRes,
      prefsRes,
    ] = await Promise.all([
      supabase.from('students').select('*').order('created_at', { ascending: false }),
      supabase.from('exams').select('*').order('created_at', { ascending: false }),
      supabase.from('questions').select('*').order('created_at', { ascending: true }),
      supabase.from('exam_results').select('*').order('created_at', { ascending: false }),
      supabase.from('syllabi').select('*').order('created_at', { ascending: false }),
      supabase.from('topics').select('*').order('created_at', { ascending: true }),
      supabase.from('support_tickets').select('*').order('inserted_at', { ascending: false }),
      supabase.from('exam_reminders').select('*'),
      supabase.from('activities').select('*').order('created_at', { ascending: false }),
      supabase.from('notifications').select('*').order('created_at', { ascending: false }),
      supabase.from('portal_preferences').select('*').eq('id', 'default').maybeSingle(),
    ]);

    const remindersMap: Record<string, ExamReminderRecord> | null =
      !remindersRes.error && remindersRes.data
        ? remindersRes.data.reduce<Record<string, ExamReminderRecord>>(
            (acc, row) => {
              acc[String(row.exam_id)] = {
                examId: String(row.exam_id),
                examTitle: String(row.exam_title),
                examCode: String(row.exam_code),
                subject: String(row.subject),
                scheduledDate: String(row.scheduled_date),
                scheduledTime: String(row.scheduled_time),
                createdAt: String(row.created_at),
              };
              return acc;
            },
            {}
          )
        : null;

    return {
      students:
        !studentsRes.error && studentsRes.data
          ? studentsRes.data.map(toStudent)
          : null,
      exams:
        !examsRes.error && examsRes.data ? examsRes.data.map(toExam) : null,
      questions:
        !questionsRes.error && questionsRes.data
          ? questionsRes.data.map(toQuestion)
          : null,
      results:
        !resultsRes.error && resultsRes.data
          ? resultsRes.data.map(toResult)
          : null,
      syllabi:
        !syllabiRes.error && syllabiRes.data
          ? syllabiRes.data.map(toSyllabus)
          : null,
      topics:
        !topicsRes.error && topicsRes.data ? topicsRes.data.map(toTopic) : null,
      tickets:
        !ticketsRes.error && ticketsRes.data
          ? ticketsRes.data.map(toTicket)
          : null,
      reminders: remindersMap,
      activities:
        !activitiesRes.error && activitiesRes.data
          ? activitiesRes.data.map((a) => ({
              id: String(a.id),
              title: String(a.title),
              subtitle: String(a.subtitle),
              timestamp: String(a.timestamp),
              category: a.category as ActivityItem['category'],
            }))
          : null,
      notifications:
        !notificationsRes.error && notificationsRes.data
          ? notificationsRes.data.map(toNotification)
          : null,
      preferences:
        !prefsRes.error && prefsRes.data
          ? {
              emailAlerts: Boolean(prefsRes.data.email_alerts),
              reminderAlerts: Boolean(prefsRes.data.reminder_alerts),
              defaultWarningLimit: Number(prefsRes.data.default_warning_limit ?? 3),
              autoSubmitOnViolationDefault: Boolean(
                prefsRes.data.auto_submit_on_violation_default
              ),
            }
          : null,
    };
  } catch (err) {
    console.warn('[Supabase] Hydration failed, falling back to local cache:', err);
    return null;
  }
}

// ---------------------------------------------------------------------------
// CRUD / Mutation helpers (fire-and-log cleanly)
// ---------------------------------------------------------------------------

async function runSafe(label: string, fn: () => PromiseLike<{ error: { message: string } | null }>): Promise<void> {
  if (!supabase) return;
  try {
    const { error } = await fn();
    if (error) console.warn(`[Supabase] ${label}:`, error.message);
  } catch (err) {
    console.warn(`[Supabase] ${label} failed:`, err);
  }
}

export const dbSync = {
  upsertStudent: (s: StudentRecord) =>
    runSafe('upsertStudent', () => supabase!.from('students').upsert(fromStudent(s))),
  deleteStudent: (id: string) =>
    runSafe('deleteStudent', () => supabase!.from('students').delete().eq('id', id)),

  upsertExam: (e: ExamRecord) =>
    runSafe('upsertExam', () => supabase!.from('exams').upsert(fromExam(e))),
  deleteExam: (id: string) =>
    runSafe('deleteExam', () => supabase!.from('exams').delete().eq('id', id)),

  upsertQuestion: (q: QuestionRecord) =>
    runSafe('upsertQuestion', () => supabase!.from('questions').upsert(fromQuestion(q))),
  upsertQuestions: (qs: QuestionRecord[]) =>
    qs.length === 0
      ? Promise.resolve()
      : runSafe('upsertQuestions', () =>
          supabase!.from('questions').upsert(qs.map(fromQuestion))
        ),
  deleteQuestion: (id: string) =>
    runSafe('deleteQuestion', () => supabase!.from('questions').delete().eq('id', id)),

  upsertResult: (r: ExamResultRecord) =>
    runSafe('upsertResult', () => supabase!.from('exam_results').upsert(fromResult(r))),

  upsertSyllabus: (s: SubjectSyllabusRecord) =>
    runSafe('upsertSyllabus', () => supabase!.from('syllabi').upsert(fromSyllabus(s))),
  deleteSyllabus: (id: string) =>
    runSafe('deleteSyllabus', () => supabase!.from('syllabi').delete().eq('id', id)),

  upsertTopic: (t: TopicRecord) =>
    runSafe('upsertTopic', () => supabase!.from('topics').upsert(fromTopic(t))),
  deleteTopic: (id: string) =>
    runSafe('deleteTopic', () => supabase!.from('topics').delete().eq('id', id)),

  upsertTicket: (t: SupportTicketRecord) =>
    runSafe('upsertTicket', () => supabase!.from('support_tickets').upsert(fromTicket(t))),
  deleteTicket: (id: string) =>
    runSafe('deleteTicket', () => supabase!.from('support_tickets').delete().eq('id', id)),

  upsertReminder: (r: ExamReminderRecord) =>
    runSafe('upsertReminder', () =>
      supabase!.from('exam_reminders').upsert({
        exam_id: r.examId,
        exam_title: r.examTitle,
        exam_code: r.examCode,
        subject: r.subject,
        scheduled_date: r.scheduledDate,
        scheduled_time: r.scheduledTime,
      })
    ),
  deleteReminder: (examId: string) =>
    runSafe('deleteReminder', () =>
      supabase!.from('exam_reminders').delete().eq('exam_id', examId)
    ),

  insertActivity: (a: ActivityItem) =>
    runSafe('insertActivity', () =>
      supabase!.from('activities').upsert({
        id: a.id,
        title: a.title,
        subtitle: a.subtitle,
        timestamp: a.timestamp,
        category: a.category,
      })
    ),

  upsertNotification: (n: NotificationItem) =>
    runSafe('upsertNotification', () =>
      supabase!.from('notifications').upsert(fromNotification(n))
    ),
  markAllNotificationsRead: (role: 'student' | 'admin') =>
    runSafe('markAllNotificationsRead', () =>
      supabase!
        .from('notifications')
        .update({ read: true })
        .in('role', [role, 'all'])
    ),

  upsertPreferences: (p: PortalPreferences) =>
    runSafe('upsertPreferences', () =>
      supabase!.from('portal_preferences').upsert({
        id: 'default',
        email_alerts: p.emailAlerts,
        reminder_alerts: p.reminderAlerts,
        default_warning_limit: p.defaultWarningLimit,
        auto_submit_on_violation_default: p.autoSubmitOnViolationDefault,
        updated_at: new Date().toISOString(),
      })
    ),

  upsertProfile: (role: 'student' | 'admin', p: ProfileEditableDetails) =>
    runSafe('upsertProfile', () =>
      supabase!.from('user_profiles').upsert({
        role,
        name: p.name,
        email: p.email,
        department: p.department,
        year: p.year ?? null,
        semester: p.semester ?? null,
        title: p.title ?? null,
        updated_at: new Date().toISOString(),
      })
    ),
};
