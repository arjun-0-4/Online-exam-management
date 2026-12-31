export type UserRole = 'student' | 'admin';

export type ExamStatus = 'Active' | 'Scheduled' | 'Completed' | 'Draft';

export type QuestionType =
  | 'MCQ'
  | 'Short Answer'
  | 'Descriptive'
  | 'Long Answer'
  | 'True/False'
  | 'Fill in the Blanks';

export type QuestionReviewStatus = 'Draft' | 'Pending Review' | 'Approved';

export type QuestionSource = 'Manual' | 'AI';

export type QuestionDifficulty = 'Easy' | 'Medium' | 'Hard';

export type DifficultyOption = QuestionDifficulty | 'Mixed';

export const PRESET_MARKS = [1, 2, 3, 5, 6, 7, 10, 13, 14, 15, 16] as const;

export const QUESTION_TYPES: QuestionType[] = [
  'MCQ',
  'Short Answer',
  'Descriptive',
  'Long Answer',
  'True/False',
  'Fill in the Blanks',
];

export type AdminPage =
  | 'admin-dashboard'
  | 'students'
  | 'exams'
  | 'create-exam'
  | 'exam-questions'
  | 'questions'
  | 'syllabus'
  | 'topics'
  | 'admin-results'
  | 'admin-support'
  | 'admin-settings'
  | 'admin-profile';

export type StudentPage =
  | 'student-dashboard'
  | 'available-exams'
  | 'completed-exams'
  | 'upcoming-exams'
  | 'exam-interface'
  | 'results'
  | 'performance-analytics'
  | 'exam-history'
  | 'student-syllabus'
  | 'student-topics'
  | 'student-support'
  | 'student-profile';

export type AppPage = 'login' | 'not-found' | AdminPage | StudentPage;

export interface UserSession {
  role: UserRole;
  id: string;
  name: string;
  email: string;
  department: string;
  year?: string;
  semester?: string;
  title?: string;
  avatarUrl: string;
}

export interface ProfileEditableDetails {
  name: string;
  email: string;
  department: string;
  year?: string;
  semester?: string;
  title?: string;
}

export interface StudentRecord {
  id: string;
  name: string;
  email: string;
  department: string;
  year: 'I Year' | 'II Year' | 'III Year' | 'IV Year';
  semester: string;
  examsTaken: number;
  avgScore: number;
  status: 'Active' | 'Inactive';
}

export interface SyllabusTopic {
  id: string;
  unit: string;
  title: string;
  description?: string;
}

export interface ExamMonitoringConfig {
  warningLimit: number;
  autoSubmitOnViolation: boolean;
}

export interface ExamRecord {
  id: string;
  title: string;
  code: string;
  subject: string;
  department: string;
  year?: string;
  semester?: string;
  durationMinutes: number;
  totalMarks: number;
  passMarks: number;
  scheduledDate: string;
  scheduledTime: string;
  status: ExamStatus;
  description: string;
  instructions?: string;
  syllabusText?: string;
  syllabusFileName?: string;
  syllabusTopics?: SyllabusTopic[];
  monitoring?: ExamMonitoringConfig;
}

export interface QuestionRecord {
  id: string;
  examId: string;
  text: string;
  type?: QuestionType; // defaults to 'MCQ' for legacy records
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  modelAnswer?: string;
  explanation?: string;
  acceptedAnswers?: string[];
  evaluationPoints?: string[];
  markingScheme?: string;
  marks: number;
  topic: string;
  topicId?: string;
  unit?: string;
  difficulty: QuestionDifficulty;
  reviewStatus?: QuestionReviewStatus; // defaults to 'Approved' for legacy records
  source?: QuestionSource; // defaults to 'Manual' for legacy records
  order?: number;
}

export interface ExamViolation {
  id: string;
  timestamp: string;
  reason: 'tab-hidden' | 'window-blur';
  countAtTime: number;
}

export interface AnswerDetail {
  questionId: string;
  questionText: string;
  questionType?: QuestionType;
  options: [string, string, string, string];
  selectedIndex: number | null;
  selectedText?: string;
  correctIndex: 0 | 1 | 2 | 3;
  modelAnswer?: string;
  explanation?: string;
  acceptedAnswers?: string[];
  evaluationPoints?: string[];
  markingScheme?: string;
  staffFeedback?: string;
  evaluatedAt?: string;
  marksAwarded: number;
  maxMarks: number;
  topic: string;
  pendingManualReview?: boolean;
}

export type ResultEvaluationStatus = 'Published' | 'Pending Evaluation';

export interface ExamResultRecord {
  id: string;
  examId: string;
  examTitle: string;
  examCode: string;
  subject: string;
  studentId: string;
  studentName: string;
  submittedAt: string;
  publishedAt?: string;
  timeTakenMinutes: number;
  totalMarks: number;
  marksObtained: number;
  passMarks: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  totalQuestions: number;
  percentage: number;
  status: 'Passed' | 'Failed';
  evaluationStatus?: ResultEvaluationStatus;
  autoSubmitted?: boolean;
  autoSubmitReason?: 'timer' | 'violations';
  violationCount?: number;
  violationLimit?: number;
  tabSwitchViolations?: ExamViolation[];
  answers: AnswerDetail[];
}

export interface ExamReminderRecord {
  examId: string;
  examTitle: string;
  examCode: string;
  subject: string;
  scheduledDate: string;
  scheduledTime: string;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  title: string;
  subtitle: string;
  timestamp: string;
  category: 'submission' | 'exam' | 'student' | 'question' | 'syllabus' | 'support';
}

export interface SyllabusSubtopic {
  id: string;
  title: string;
}

export interface SyllabusTopicItem {
  id: string;
  title: string;
  subtopics: SyllabusSubtopic[];
}

export interface SyllabusUnitItem {
  id: string;
  unitNumber: string;
  title: string;
  topics: SyllabusTopicItem[];
}

export type SyllabusStatus = 'Published' | 'Draft' | 'Archived';

export interface SubjectSyllabusRecord {
  id: string;
  code: string;
  name: string;
  course?: string;
  department: string;
  year: string;
  semester: string;
  description?: string;
  status: SyllabusStatus;
  updatedAt: string;
  syllabusText: string;
  syllabusFileName?: string;
  units: SyllabusUnitItem[];
}

export interface TopicRecord {
  id: string;
  syllabusId: string;
  subject: string;
  unit: string;
  title: string;
  description: string;
  subtopics: string[];
  updatedAt: string;
}

export type SupportTicketStatus = 'Open' | 'In Progress' | 'Resolved';

export interface SupportTicketRecord {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  requesterRole: UserRole;
  category: string;
  subject: string;
  description: string;
  status: SupportTicketStatus;
  createdAt: string;
  updatedAt: string;
  adminNote?: string;
  isSample?: boolean;
}

export interface FaqItem {
  id: string;
  category:
    | 'Login & Account'
    | 'Exam Instructions'
    | 'Timer & Monitoring'
    | 'Results & Marks'
    | 'Technical';
  question: string;
  answer: string;
  roles: UserRole[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  role: UserRole | 'all';
  read: boolean;
  targetPage?: AppPage;
}

export interface PortalPreferences {
  emailAlerts: boolean;
  reminderAlerts: boolean;
  defaultWarningLimit: number;
  autoSubmitOnViolationDefault: boolean;
}
