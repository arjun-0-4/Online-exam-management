export type UserRole = 'student' | 'admin';

export type ExamStatus = 'Active' | 'Scheduled' | 'Completed' | 'Draft';

export type AdminPage =
  | 'admin-dashboard'
  | 'students'
  | 'exams'
  | 'questions';

export type StudentPage =
  | 'student-dashboard'
  | 'exam-interface'
  | 'results'
  | 'exam-history';

export type AppPage = 'login' | AdminPage | StudentPage;

export interface UserSession {
  role: UserRole;
  id: string;
  name: string;
  email: string;
  department: string;
  year?: string;
  avatarUrl: string;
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

export interface ExamRecord {
  id: string;
  title: string;
  code: string;
  subject: string;
  department: string;
  durationMinutes: number;
  totalMarks: number;
  passMarks: number;
  scheduledDate: string;
  scheduledTime: string;
  status: ExamStatus;
  description: string;
}

export interface QuestionRecord {
  id: string;
  examId: string;
  text: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  marks: number;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

export interface AnswerDetail {
  questionId: string;
  questionText: string;
  options: [string, string, string, string];
  selectedIndex: number | null;
  correctIndex: 0 | 1 | 2 | 3;
  marksAwarded: number;
  maxMarks: number;
  topic: string;
}

export interface ExamResultRecord {
  id: string;
  examId: string;
  examTitle: string;
  examCode: string;
  subject: string;
  studentId: string;
  studentName: string;
  submittedAt: string;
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
  autoSubmitted?: boolean;
  answers: AnswerDetail[];
}

export interface ActivityItem {
  id: string;
  title: string;
  subtitle: string;
  timestamp: string;
  category: 'submission' | 'exam' | 'student' | 'question';
}
