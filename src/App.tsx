import { useCallback, useEffect, useState } from 'react';
import {
  ActivityItem,
  AdminPage,
  AppPage,
  ExamRecord,
  ExamReminderRecord,
  ExamResultRecord,
  NotificationItem,
  PortalPreferences,
  ProfileEditableDetails,
  QuestionRecord,
  StudentPage,
  StudentRecord,
  SubjectSyllabusRecord,
  SupportTicketRecord,
  TopicRecord,
  UserRole,
  UserSession,
} from './types/exam';
import {
  clearAllDemoStorage,
  loadReminders,
  loadStoredActivities,
  loadStoredExams,
  loadStoredNotifications,
  loadStoredPreferences,
  loadStoredProfile,
  loadStoredQuestions,
  loadStoredResults,
  loadStoredStudents,
  loadStoredSyllabi,
  loadStoredTickets,
  loadStoredTopics,
  saveReminders,
  saveStoredActivities,
  saveStoredExams,
  saveStoredNotifications,
  saveStoredPreferences,
  saveStoredProfile,
  saveStoredQuestions,
  saveStoredResults,
  saveStoredStudents,
  saveStoredSyllabi,
  saveStoredTickets,
  saveStoredTopics,
} from './services/storageService';
import {
  ASSETS,
  CURRENT_ADMIN,
  CURRENT_STUDENT,
  INITIAL_ACTIVITY,
  INITIAL_EXAMS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PREFERENCES,
  INITIAL_QUESTIONS,
  INITIAL_RESULTS,
  INITIAL_STUDENTS,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_SYLLABI,
  INITIAL_TOPICS,
} from './data/mockData';
import { AppShell } from './components/layout/AppShell';
import { Toast, ToastMessage } from './components/common/Toast';
import { LoginPage } from './pages/LoginPage';
import { isSupabaseConfigured } from './lib/supabase';
import { dbSync, loadAllPortalData } from './services/supabaseService';
import { NotFoundPage } from './pages/NotFoundPage';
import { HelpSupportPage } from './pages/HelpSupportPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { StudentManagement } from './pages/admin/StudentManagement';
import { ExamManagement } from './pages/admin/ExamManagement';
import { CreateExamPage } from './pages/admin/CreateExamPage';
import { ExamQuestionStudio } from './pages/admin/ExamQuestionStudio';
import { QuestionManagement } from './pages/admin/QuestionManagement';
import { SyllabusManagement } from './pages/admin/SyllabusManagement';
import { TopicsManagement } from './pages/admin/TopicsManagement';
import { AdminResultsPage } from './pages/admin/AdminResultsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { PerformanceAnalyticsPage } from './pages/student/PerformanceAnalyticsPage';
import { StudentSyllabusPage } from './pages/student/StudentSyllabusPage';
import { StudentTopicsPage } from './pages/student/StudentTopicsPage';
import { ExamInterface } from './pages/student/ExamInterface';
import { ResultsPage } from './pages/student/ResultsPage';
import { ExamHistory } from './pages/student/ExamHistory';

const ADMIN_PAGES = new Set<AppPage>([
  'admin-dashboard',
  'students',
  'exams',
  'create-exam',
  'exam-questions',
  'questions',
  'syllabus',
  'topics',
  'admin-results',
  'admin-support',
  'admin-settings',
  'admin-profile',
]);

const STUDENT_PAGES = new Set<AppPage>([
  'student-dashboard',
  'available-exams',
  'completed-exams',
  'upcoming-exams',
  'exam-interface',
  'results',
  'performance-analytics',
  'exam-history',
  'student-syllabus',
  'student-topics',
  'student-support',
  'student-profile',
]);

const PAGE_META: Record<
  Exclude<AppPage, 'login' | 'exam-interface'>,
  { title: string; breadcrumb: string }
> = {
  'admin-dashboard': {
    title: 'Admin Dashboard',
    breadcrumb: 'Admin Portal / Overview',
  },
  students: {
    title: 'Students',
    breadcrumb: 'Admin Portal / Student Management',
  },
  exams: {
    title: 'Exams',
    breadcrumb: 'Admin Portal / Examination Management',
  },
  'create-exam': {
    title: 'Create Examination',
    breadcrumb: 'Admin Portal / Exams / Create Exam',
  },
  'exam-questions': {
    title: 'Question Studio',
    breadcrumb: 'Admin Portal / Exams / Question Builder',
  },
  questions: {
    title: 'Question Bank',
    breadcrumb: 'Admin Portal / Question Management',
  },
  syllabus: {
    title: 'Syllabus',
    breadcrumb: 'Admin Portal / Curriculum / Syllabus',
  },
  topics: {
    title: 'Topics',
    breadcrumb: 'Admin Portal / Curriculum / Topics',
  },
  'admin-results': {
    title: 'Results & Reports',
    breadcrumb: 'Admin Portal / Results & Reports',
  },
  'admin-support': {
    title: 'Help & Support',
    breadcrumb: 'Admin Portal / Support Management',
  },
  'admin-settings': {
    title: 'Settings',
    breadcrumb: 'Admin Portal / Portal Settings',
  },
  'admin-profile': {
    title: 'Admin Profile',
    breadcrumb: 'Admin Portal / Profile',
  },
  'student-dashboard': {
    title: 'Student Dashboard',
    breadcrumb: 'Student Portal / Overview',
  },
  'available-exams': {
    title: 'Available Exams',
    breadcrumb: 'Student Portal / Available Exams',
  },
  'completed-exams': {
    title: 'Completed Exams',
    breadcrumb: 'Student Portal / Completed Exams',
  },
  'upcoming-exams': {
    title: 'Upcoming Exams & Reminders',
    breadcrumb: 'Student Portal / Schedule',
  },
  results: {
    title: 'My Results',
    breadcrumb: 'Student Portal / Examination Results',
  },
  'performance-analytics': {
    title: 'Performance Analytics',
    breadcrumb: 'Student Portal / Analytics',
  },
  'exam-history': {
    title: 'Exam History',
    breadcrumb: 'Student Portal / History',
  },
  'student-syllabus': {
    title: 'Syllabus',
    breadcrumb: 'Student Portal / Assigned Syllabus (Read-only)',
  },
  'student-topics': {
    title: 'Topics',
    breadcrumb: 'Student Portal / Subject Topics (Read-only)',
  },
  'student-support': {
    title: 'Help & Support',
    breadcrumb: 'Student Portal / Help Center',
  },
  'student-profile': {
    title: 'Profile',
    breadcrumb: 'Student Portal / Account Profile',
  },
  'not-found': {
    title: 'Page Not Found',
    breadcrumb: 'Error 404',
  },
};

export default function App() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [page, setPage] = useState<AppPage>('login');
  const [attemptedPage, setAttemptedPage] = useState<string | undefined>(
    undefined
  );

  // Local demo state persisted to localStorage (ready for Flask + MySQL REST API)
  const [students, setStudents] = useState<StudentRecord[]>(() =>
    loadStoredStudents(INITIAL_STUDENTS)
  );
  const [exams, setExams] = useState<ExamRecord[]>(() =>
    loadStoredExams(INITIAL_EXAMS)
  );
  const [questions, setQuestions] = useState<QuestionRecord[]>(() =>
    loadStoredQuestions(INITIAL_QUESTIONS)
  );
  const [results, setResults] = useState<ExamResultRecord[]>(() =>
    loadStoredResults(INITIAL_RESULTS)
  );
  const [activities, setActivities] = useState<ActivityItem[]>(() =>
    loadStoredActivities(INITIAL_ACTIVITY)
  );
  const [reminders, setReminders] = useState<Record<string, ExamReminderRecord>>(
    () => loadReminders()
  );
  const [syllabi, setSyllabi] = useState<SubjectSyllabusRecord[]>(() =>
    loadStoredSyllabi(INITIAL_SYLLABI)
  );
  const [topics, setTopics] = useState<TopicRecord[]>(() =>
    loadStoredTopics(INITIAL_TOPICS)
  );
  const [tickets, setTickets] = useState<SupportTicketRecord[]>(() =>
    loadStoredTickets(INITIAL_SUPPORT_TICKETS)
  );
  const [preferences, setPreferences] = useState<PortalPreferences>(() =>
    loadStoredPreferences(INITIAL_PREFERENCES)
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadStoredNotifications(INITIAL_NOTIFICATIONS)
  );

  const [activeExam, setActiveExam] = useState<ExamRecord | null>(null);
  const [activeStudioExamId, setActiveStudioExamId] = useState<string | null>(
    null
  );
  const [selectedResultId, setSelectedResultId] = useState<string | null>(
    () => loadStoredResults(INITIAL_RESULTS)[0]?.id ?? null
  );
  const [questionExamFilter, setQuestionExamFilter] = useState<string>('All');
  const [questionTopicFilter, setQuestionTopicFilter] = useState<string>('All');
  const [topicsSyllabusFilter, setTopicsSyllabusFilter] = useState<string>('All');
  const [quickCreateTarget, setQuickCreateTarget] = useState<
    'student' | 'exam' | 'question' | null
  >(null);
  const [adminResultDetailId, setAdminResultDetailId] = useState<string | null>(
    null
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Sync demo data to localStorage for refresh persistence
  useEffect(() => saveStoredStudents(students), [students]);
  useEffect(() => saveStoredExams(exams), [exams]);
  useEffect(() => saveStoredQuestions(questions), [questions]);
  useEffect(() => saveStoredResults(results), [results]);
  useEffect(() => saveStoredActivities(activities), [activities]);
  useEffect(() => saveReminders(reminders), [reminders]);
  useEffect(() => saveStoredSyllabi(syllabi), [syllabi]);
  useEffect(() => saveStoredTopics(topics), [topics]);
  useEffect(() => saveStoredTickets(tickets), [tickets]);
  useEffect(() => saveStoredPreferences(preferences), [preferences]);
  useEffect(() => saveStoredNotifications(notifications), [notifications]);

  // Hydrate live data from Supabase Postgres (falls back gracefully to localStorage cache)
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    loadAllPortalData().then((data) => {
      if (!active || !data) return;
      if (data.students) setStudents(data.students);
      if (data.exams) setExams(data.exams);
      if (data.questions) setQuestions(data.questions);
      if (data.results) {
        setResults(data.results);
        setSelectedResultId((prev) => prev ?? data.results![0]?.id ?? null);
      }
      if (data.syllabi) setSyllabi(data.syllabi);
      if (data.topics) setTopics(data.topics);
      if (data.tickets) setTickets(data.tickets);
      if (data.reminders) setReminders(data.reminders);
      if (data.activities) setActivities(data.activities);
      if (data.notifications) setNotifications(data.notifications);
      if (data.preferences) setPreferences(data.preferences);
    });
    return () => {
      active = false;
    };
  }, []);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'success') => {
      setToast({ id: Date.now(), text, tone });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const addActivity = useCallback(
    (
      title: string,
      subtitle: string,
      category: ActivityItem['category']
    ) => {
      const item: ActivityItem = {
        id: `ACT-${Date.now()}`,
        title,
        subtitle,
        timestamp: 'Just now',
        category,
      };
      setActivities((prev) => [item, ...prev]);
      void dbSync.insertActivity(item);
    },
    []
  );

  const pushNotification = useCallback(
    (
      title: string,
      message: string,
      role: NotificationItem['role'],
      targetPage?: AppPage
    ) => {
      const item: NotificationItem = {
        id: `NOTIF-${Date.now()}`,
        title,
        message,
        timestamp: 'Just now',
        role,
        read: false,
        targetPage,
      };
      setNotifications((prev) => [item, ...prev]);
      void dbSync.upsertNotification(item);
    },
    []
  );

  const handleLogin = (role: UserRole, email: string) => {
    if (role === 'admin') {
      const saved = loadStoredProfile('admin', {
        name: CURRENT_ADMIN.name,
        email,
        department: CURRENT_ADMIN.department,
        title: 'Exam Controller',
      });
      setSession({
        role: 'admin',
        id: CURRENT_ADMIN.id,
        name: saved.name,
        email: email || saved.email,
        department: saved.department,
        title: saved.title ?? 'Exam Controller',
        avatarUrl: ASSETS.adminAvatar,
      });
      setPage('admin-dashboard');
      showToast('Signed in to the Admin Portal.');
    } else {
      const saved = loadStoredProfile('student', {
        name: CURRENT_STUDENT.name,
        email,
        department: CURRENT_STUDENT.department,
        year: CURRENT_STUDENT.year,
        semester: CURRENT_STUDENT.semester,
      });
      setSession({
        role: 'student',
        id: CURRENT_STUDENT.id,
        name: saved.name,
        email: email || saved.email,
        department: saved.department,
        year: saved.year ?? CURRENT_STUDENT.year,
        semester: saved.semester ?? CURRENT_STUDENT.semester,
        avatarUrl: ASSETS.studentAvatar,
      });
      setPage('student-dashboard');
      showToast(`Welcome back, ${saved.name}.`);
    }
  };

  const handleLogout = () => {
    setSession(null);
    setActiveExam(null);
    setActiveStudioExamId(null);
    setQuickCreateTarget(null);
    setAdminResultDetailId(null);
    setPage('login');
  };

  const handleSaveProfile = (details: ProfileEditableDetails) => {
    if (!session) return;
    saveStoredProfile(session.role, details);
    void dbSync.upsertProfile(session.role, details);
    setSession((prev) =>
      prev
        ? {
            ...prev,
            name: details.name,
            email: details.email,
            department: details.department,
            year: details.year ?? prev.year,
            semester: details.semester ?? prev.semester,
            title: details.title ?? prev.title,
          }
        : prev
    );
    showToast('Profile details updated.');
  };

  // Role-based access guard
  const handleNavigate = (nextPage: AppPage) => {
    if (session) {
      if (session.role === 'student' && ADMIN_PAGES.has(nextPage)) {
        setAttemptedPage(nextPage);
        setPage('not-found');
        showToast('Access restricted: Admin permission required.', 'info');
        return;
      }
      if (session.role === 'admin' && STUDENT_PAGES.has(nextPage)) {
        setAttemptedPage(nextPage);
        setPage('not-found');
        showToast('This view is reserved for students.', 'info');
        return;
      }
    }

    if (nextPage === 'questions') {
      setQuestionExamFilter('All');
      setQuestionTopicFilter('All');
    }
    if (nextPage === 'topics' || nextPage === 'student-topics') {
      setTopicsSyllabusFilter('All');
    }
    if (nextPage === 'admin-results') {
      setAdminResultDetailId(null);
    }
    setAttemptedPage(undefined);
    setPage(nextPage);
  };

  // Admin Student CRUD
  const handleAddStudent = (student: StudentRecord) => {
    setStudents((prev) => [student, ...prev]);
    void dbSync.upsertStudent(student);
    addActivity(
      `New student added: ${student.name}`,
      `${student.id} · ${student.department}`,
      'student'
    );
    showToast(`Added student ${student.name}.`);
  };

  const handleUpdateStudent = (student: StudentRecord) => {
    setStudents((prev) =>
      prev.map((item) => (item.id === student.id ? student : item))
    );
    void dbSync.upsertStudent(student);
    showToast(`Updated record for ${student.name}.`);
  };

  const handleDeleteStudent = (id: string) => {
    const target = students.find((s) => s.id === id);
    setStudents((prev) => prev.filter((item) => item.id !== id));
    void dbSync.deleteStudent(id);
    showToast(`Removed ${target?.name ?? 'student'} from roster.`, 'info');
  };

  // Admin Exam CRUD
  const handleAddExam = (exam: ExamRecord) => {
    setExams((prev) => [exam, ...prev]);
    void dbSync.upsertExam(exam);
    addActivity(
      `Examination created: ${exam.title}`,
      `${exam.code} · ${exam.durationMinutes} mins · ${exam.totalMarks} marks`,
      'exam'
    );
    showToast(`Created examination "${exam.title}".`);
  };

  const handleUpdateExam = (exam: ExamRecord) => {
    setExams((prev) =>
      prev.map((item) => (item.id === exam.id ? exam : item))
    );
    void dbSync.upsertExam(exam);
    if (exam.status === 'Active') {
      pushNotification(
        'Exam Published',
        `${exam.code} (${exam.title}) is now open for student attempts.`,
        'student',
        'available-exams'
      );
    }
    showToast(`Updated examination "${exam.title}".`);
  };

  const handleDeleteExam = (id: string) => {
    const target = exams.find((e) => e.id === id);
    setExams((prev) => prev.filter((item) => item.id !== id));
    void dbSync.deleteExam(id);
    showToast(`Deleted "${target?.title ?? 'examination'}".`, 'info');
  };

  // Admin Question CRUD
  const handleAddQuestion = (question: QuestionRecord) => {
    setQuestions((prev) => [...prev, question]);
    void dbSync.upsertQuestion(question);
    addActivity(
      `New ${question.type ?? 'MCQ'} question added${
        question.source === 'AI' ? ' (AI Draft)' : ''
      }`,
      `${question.topic} · ${question.marks} marks`,
      'question'
    );
    showToast(
      question.reviewStatus === 'Draft'
        ? 'Question saved as Draft.'
        : 'Added question to the bank.'
    );
  };

  const handleAddManyQuestions = (newQuestions: QuestionRecord[]) => {
    if (newQuestions.length === 0) return;
    setQuestions((prev) => [...prev, ...newQuestions]);
    void dbSync.upsertQuestions(newQuestions);
    addActivity(
      `${newQuestions.length} AI draft question(s) added`,
      `Pending staff review & approval`,
      'question'
    );
    showToast(
      `Added ${newQuestions.length} draft question(s) to the exam question bank.`
    );
  };

  const handleReorderExamQuestions = (examId: string, orderedIds: string[]) => {
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx + 1]));
    const changed: QuestionRecord[] = [];
    setQuestions((prev) =>
      prev.map((item) => {
        if (item.examId === examId && orderMap.has(item.id)) {
          const next = { ...item, order: orderMap.get(item.id) };
          changed.push(next);
          return next;
        }
        return item;
      })
    );
    if (changed.length > 0) void dbSync.upsertQuestions(changed);
  };

  const handleApproveAllDrafts = (examId: string) => {
    const changed: QuestionRecord[] = [];
    setQuestions((prev) =>
      prev.map((item) => {
        if (
          item.examId === examId &&
          (item.reviewStatus === 'Draft' ||
            item.reviewStatus === 'Pending Review')
        ) {
          const next: QuestionRecord = { ...item, reviewStatus: 'Approved' };
          changed.push(next);
          return next;
        }
        return item;
      })
    );
    if (changed.length > 0) {
      void dbSync.upsertQuestions(changed);
      showToast(`Approved ${changed.length} question(s).`);
    }
  };

  const handleUpdateResult = (
    updated: ExamResultRecord,
    publishedNow: boolean
  ) => {
    setResults((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    void dbSync.upsertResult(updated);
    if (publishedNow) {
      addActivity(
        `Final result published: ${updated.studentName}`,
        `${updated.examCode} · ${updated.marksObtained}/${updated.totalMarks} (${updated.percentage}%)`,
        'submission'
      );
      pushNotification(
        'Final Result Published',
        `${updated.examCode} manual evaluation complete: ${updated.marksObtained}/${updated.totalMarks} (${updated.percentage}%).`,
        'student',
        'results'
      );
      showToast(`Published final result for ${updated.studentName}.`);
    } else {
      showToast('Saved evaluation progress.', 'info');
    }
  };

  const handleUpdateQuestion = (question: QuestionRecord) => {
    setQuestions((prev) =>
      prev.map((item) => (item.id === question.id ? question : item))
    );
    void dbSync.upsertQuestion(question);
    showToast('Updated question.');
  };

  const handleDeleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((item) => item.id !== id));
    void dbSync.deleteQuestion(id);
    showToast('Deleted question.', 'info');
  };

  // Admin Syllabus CRUD (reflects immediately in student read-only view)
  const handleAddSyllabus = (item: SubjectSyllabusRecord) => {
    setSyllabi((prev) => [item, ...prev]);
    void dbSync.upsertSyllabus(item);
    addActivity(
      `Syllabus added: ${item.name}`,
      `${item.code} · ${item.year} · ${item.status}`,
      'syllabus'
    );
    if (item.status === 'Published') {
      pushNotification(
        'New Syllabus Published',
        `${item.code} — ${item.name} syllabus is now available.`,
        'student',
        'student-syllabus'
      );
    }
    showToast(`Created syllabus for "${item.name}".`);
  };

  const handleUpdateSyllabus = (item: SubjectSyllabusRecord) => {
    setSyllabi((prev) => prev.map((s) => (s.id === item.id ? item : s)));
    void dbSync.upsertSyllabus(item);
    addActivity(
      `Syllabus updated: ${item.name}`,
      `${item.code} · ${item.status}`,
      'syllabus'
    );
    showToast(`Updated syllabus "${item.name}".`);
  };

  const handleDeleteSyllabus = (id: string) => {
    const target = syllabi.find((s) => s.id === id);
    setSyllabi((prev) => prev.filter((s) => s.id !== id));
    void dbSync.deleteSyllabus(id);
    showToast(`Deleted syllabus "${target?.name ?? 'item'}".`, 'info');
  };

  // Admin Topics CRUD (reflects immediately in student read-only view)
  const handleAddTopic = (topic: TopicRecord) => {
    setTopics((prev) => [topic, ...prev]);
    void dbSync.upsertTopic(topic);
    addActivity(
      `Topic added: ${topic.title}`,
      `${topic.subject} · ${topic.unit}`,
      'syllabus'
    );
    showToast(`Added topic "${topic.title}".`);
  };

  const handleUpdateTopic = (topic: TopicRecord) => {
    setTopics((prev) => prev.map((t) => (t.id === topic.id ? topic : t)));
    void dbSync.upsertTopic(topic);
    showToast(`Updated topic "${topic.title}".`);
  };

  const handleDeleteTopic = (id: string) => {
    const target = topics.find((t) => t.id === id);
    setTopics((prev) => prev.filter((t) => t.id !== id));
    void dbSync.deleteTopic(id);
    showToast(`Deleted topic "${target?.title ?? 'topic'}".`, 'info');
  };

  // Support Tickets (shared between Student & Admin)
  const handleCreateTicket = (ticket: SupportTicketRecord) => {
    setTickets((prev) => [ticket, ...prev]);
    void dbSync.upsertTicket(ticket);
    addActivity(
      `Support ticket raised: ${ticket.id}`,
      `${ticket.requesterName} · ${ticket.category}`,
      'support'
    );
    pushNotification(
      `New Support Ticket (${ticket.id})`,
      `${ticket.requesterName}: ${ticket.subject}`,
      'admin',
      'admin-support'
    );
    showToast(`Submitted support ticket ${ticket.id}.`);
  };

  const handleUpdateTicket = (ticket: SupportTicketRecord) => {
    setTickets((prev) => prev.map((t) => (t.id === ticket.id ? ticket : t)));
    void dbSync.upsertTicket(ticket);
    if (ticket.requesterRole === 'student') {
      pushNotification(
        `Ticket ${ticket.id} Updated`,
        `Status is now "${ticket.status}". Open Help & Support to read the response.`,
        'student',
        'student-support'
      );
    }
    showToast(`Updated ticket ${ticket.id} (${ticket.status}).`);
  };

  const handleDeleteTicket = (id: string) => {
    setTickets((prev) => prev.filter((t) => t.id !== id));
    void dbSync.deleteTicket(id);
    showToast(`Removed ticket ${id}.`, 'info');
  };

  // Reminders (duplicate-safe & persistent)
  const handleToggleReminder = (exam: ExamRecord) => {
    if (reminders[exam.id]) {
      showToast('Reminder is already set for this examination.', 'info');
      return;
    }
    const record: ExamReminderRecord = {
      examId: exam.id,
      examTitle: exam.title,
      examCode: exam.code,
      subject: exam.subject,
      scheduledDate: exam.scheduledDate,
      scheduledTime: exam.scheduledTime,
      createdAt: new Date().toISOString(),
    };
    setReminders((prev) => ({
      ...prev,
      [exam.id]: record,
    }));
    void dbSync.upsertReminder(record);
    showToast(`Reminder saved for "${exam.title}".`);
  };

  const handleCancelReminder = (examId: string) => {
    setReminders((prev) => {
      if (!prev[examId]) return prev;
      const next = { ...prev };
      delete next[examId];
      return next;
    });
    void dbSync.deleteReminder(examId);
    showToast('Exam reminder cancelled.', 'info');
  };

  // Student Exam Flow
  const handleStartExam = (exam: ExamRecord) => {
    setActiveExam(exam);
    setPage('exam-interface');
  };

  const handleSubmitExam = (result: ExamResultRecord) => {
    setResults((prev) => [result, ...prev]);
    void dbSync.upsertResult(result);
    setSelectedResultId(result.id);
    setActiveExam(null);
    setPage('results');
    addActivity(
      `${result.studentName} submitted ${result.examTitle}`,
      `Scored ${result.marksObtained}/${result.totalMarks} (${result.percentage}%)`,
      'submission'
    );
    pushNotification(
      'Exam Result Ready',
      `${result.examCode} graded: ${result.marksObtained}/${result.totalMarks} (${result.percentage}%).`,
      'student',
      'results'
    );
    showToast(
      result.autoSubmitted
        ? result.autoSubmitReason === 'violations'
          ? 'Focus warning limit reached — exam auto-submitted.'
          : 'Time expired — exam auto-submitted.'
        : 'Examination submitted successfully.'
    );
  };

  const handleViewResult = (resultId: string) => {
    setSelectedResultId(resultId);
    setPage('results');
  };

  const handleAdminQuickAction = (
    action: 'create-exam' | 'add-student' | 'add-question' | 'view-results'
  ) => {
    if (action === 'create-exam') {
      setPage('create-exam');
    } else if (action === 'add-student') {
      setQuickCreateTarget('student');
      setPage('students');
    } else if (action === 'add-question') {
      setQuestionExamFilter('All');
      setQuestionTopicFilter('All');
      setQuickCreateTarget('question');
      setPage('questions');
    } else {
      setAdminResultDetailId(null);
      setPage('admin-results');
    }
  };

  const handleCreateExamAndContinue = (exam: ExamRecord) => {
    const withDefaultPolicy: ExamRecord = {
      ...exam,
      monitoring: exam.monitoring ?? {
        warningLimit: preferences.defaultWarningLimit,
        autoSubmitOnViolation: preferences.autoSubmitOnViolationDefault,
      },
    };
    handleAddExam(withDefaultPolicy);
    setActiveStudioExamId(withDefaultPolicy.id);
    setPage('exam-questions');
  };

  const handleManageQuestionsForExam = (examId: string) => {
    setActiveStudioExamId(examId);
    setPage('exam-questions');
  };

  const handleMarkNotificationRead = (id: string) => {
    const target = notifications.find((n) => n.id === id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    if (target) void dbSync.upsertNotification({ ...target, read: true });
  };

  const handleMarkAllNotificationsRead = () => {
    if (!session) return;
    setNotifications((prev) =>
      prev.map((n) =>
        n.role === 'all' || n.role === session.role ? { ...n, read: true } : n
      )
    );
    void dbSync.markAllNotificationsRead(session.role);
  };

  const handleSavePreferences = (prefs: PortalPreferences) => {
    setPreferences(prefs);
    void dbSync.upsertPreferences(prefs);
    showToast('Portal preferences saved.');
  };

  const handleResetDemoData = () => {
    clearAllDemoStorage();
    setStudents(INITIAL_STUDENTS);
    setExams(INITIAL_EXAMS);
    setQuestions(INITIAL_QUESTIONS);
    setResults(INITIAL_RESULTS);
    setActivities(INITIAL_ACTIVITY);
    setReminders({});
    setSyllabi(INITIAL_SYLLABI);
    setTopics(INITIAL_TOPICS);
    setTickets(INITIAL_SUPPORT_TICKETS);
    setPreferences(INITIAL_PREFERENCES);
    setNotifications(INITIAL_NOTIFICATIONS);
    showToast('Local demo data restored to defaults.');
  };

  // Login Screen
  if (!session || page === 'login') {
    return (
      <>
        <LoginPage onLogin={handleLogin} />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  // Distraction-Free Examination Interface (only approved questions, ordered)
  if (page === 'exam-interface' && activeExam) {
    const examQuestions = questions
      .filter(
        (q) =>
          q.examId === activeExam.id &&
          (q.reviewStatus ?? 'Approved') === 'Approved'
      )
      .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
    return (
      <>
        <ExamInterface
          session={session}
          exam={activeExam}
          questions={examQuestions}
          onSubmitExam={handleSubmitExam}
          onExit={() => {
            setActiveExam(null);
            setPage('student-dashboard');
          }}
        />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  const meta =
    page !== 'exam-interface'
      ? PAGE_META[page]
      : { title: 'Examination', breadcrumb: 'Student Portal' };

  const completedExamIds = new Set(results.map((r) => r.examId));
  const availableCount = exams.filter(
    (e) => e.status === 'Active' && !completedExamIds.has(e.id)
  ).length;
  const upcomingCount = exams.filter((e) => e.status === 'Scheduled').length;
  const openTicketsCount = tickets.filter((t) => t.status === 'Open').length;

  const studentNavBadges: Partial<Record<StudentPage, number>> = {
    'available-exams': availableCount,
    'upcoming-exams': upcomingCount,
  };

  const adminNavBadges: Partial<Record<AdminPage, number>> = {
    students: students.length,
    exams: exams.length,
    questions: questions.length,
    syllabus: syllabi.length,
    topics: topics.length,
    'admin-results': results.length,
    'admin-support': openTicketsCount,
  };

  return (
    <>
      <AppShell
        session={session}
        activePage={page}
        pageTitle={meta.title}
        breadcrumb={meta.breadcrumb}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
        navBadges={
          session.role === 'student' ? studentNavBadges : adminNavBadges
        }
      >
        {/* 404 / Access Denied Screen */}
        {page === 'not-found' && (
          <NotFoundPage
            role={session.role}
            attemptedPage={attemptedPage}
            onNavigate={handleNavigate}
          />
        )}

        {/* ==================== ADMIN ROUTES ==================== */}
        {session.role === 'admin' && page === 'admin-dashboard' && (
          <AdminDashboard
            students={students}
            exams={exams}
            questions={questions}
            results={results}
            activities={activities}
            onNavigate={handleNavigate}
            onQuickAction={handleAdminQuickAction}
            onManageQuestions={handleManageQuestionsForExam}
          />
        )}

        {session.role === 'admin' && page === 'students' && (
          <StudentManagement
            students={students}
            autoOpenCreate={quickCreateTarget === 'student'}
            onAutoOpenHandled={() => setQuickCreateTarget(null)}
            onAddStudent={handleAddStudent}
            onUpdateStudent={handleUpdateStudent}
            onDeleteStudent={handleDeleteStudent}
          />
        )}

        {session.role === 'admin' && page === 'exams' && (
          <ExamManagement
            exams={exams}
            questions={questions}
            autoOpenCreate={quickCreateTarget === 'exam'}
            onAutoOpenHandled={() => setQuickCreateTarget(null)}
            onOpenCreateExam={() => setPage('create-exam')}
            onAddExam={handleAddExam}
            onUpdateExam={handleUpdateExam}
            onDeleteExam={handleDeleteExam}
            onManageQuestions={handleManageQuestionsForExam}
          />
        )}

        {session.role === 'admin' && page === 'create-exam' && (
          <CreateExamPage
            onCancel={() => setPage('exams')}
            onContinueToQuestions={handleCreateExamAndContinue}
          />
        )}

        {session.role === 'admin' &&
          page === 'exam-questions' &&
          (() => {
            const studioExam =
              exams.find((e) => e.id === activeStudioExamId) ?? exams[0];
            if (!studioExam) {
              return (
                <ExamManagement
                  exams={exams}
                  questions={questions}
                  onOpenCreateExam={() => setPage('create-exam')}
                  onAddExam={handleAddExam}
                  onUpdateExam={handleUpdateExam}
                  onDeleteExam={handleDeleteExam}
                  onManageQuestions={handleManageQuestionsForExam}
                />
              );
            }
            return (
              <ExamQuestionStudio
                exam={studioExam}
                exams={exams}
                questions={questions}
                syllabi={syllabi}
                topics={topics}
                onBack={() => setPage('exams')}
                onUpdateExam={handleUpdateExam}
                onAddQuestion={handleAddQuestion}
                onAddManyQuestions={handleAddManyQuestions}
                onUpdateQuestion={handleUpdateQuestion}
                onDeleteQuestion={handleDeleteQuestion}
                onReorderExamQuestions={handleReorderExamQuestions}
                onApproveAllDrafts={handleApproveAllDrafts}
                onNotify={(msg, tone = 'success') => showToast(msg, tone)}
              />
            );
          })()}

        {session.role === 'admin' && page === 'questions' && (
          <QuestionManagement
            key={`${questionExamFilter}-${questionTopicFilter}`}
            exams={exams}
            questions={questions}
            results={results}
            topics={topics}
            selectedExamId={questionExamFilter}
            initialTopicFilter={questionTopicFilter}
            autoOpenCreate={quickCreateTarget === 'question'}
            onAutoOpenHandled={() => setQuickCreateTarget(null)}
            onAddQuestion={handleAddQuestion}
            onUpdateQuestion={handleUpdateQuestion}
            onDeleteQuestion={handleDeleteQuestion}
          />
        )}

        {session.role === 'admin' && page === 'syllabus' && (
          <SyllabusManagement
            syllabi={syllabi}
            topics={topics}
            onAddSyllabus={handleAddSyllabus}
            onUpdateSyllabus={handleUpdateSyllabus}
            onDeleteSyllabus={handleDeleteSyllabus}
            onOpenTopicsForSyllabus={(sylId) => {
              setTopicsSyllabusFilter(sylId);
              setPage('topics');
            }}
          />
        )}

        {session.role === 'admin' && page === 'topics' && (
          <TopicsManagement
            key={topicsSyllabusFilter}
            syllabi={syllabi}
            topics={topics}
            questions={questions}
            initialSyllabusFilter={topicsSyllabusFilter}
            onAddTopic={handleAddTopic}
            onUpdateTopic={handleUpdateTopic}
            onDeleteTopic={handleDeleteTopic}
            onViewQuestionsForTopic={(topicTitle) => {
              setQuestionExamFilter('All');
              setQuestionTopicFilter(topicTitle);
              setPage('questions');
            }}
          />
        )}

        {session.role === 'admin' &&
          page === 'admin-results' &&
          (adminResultDetailId ? (
            <ResultsPage
              results={results}
              selectedResultId={adminResultDetailId}
              onSelectResult={setAdminResultDetailId}
              isAdmin
              onUpdateResult={handleUpdateResult}
              onNavigate={(target) => {
                if (
                  target === 'student-dashboard' ||
                  target === 'exam-history' ||
                  target === 'admin-results'
                ) {
                  setAdminResultDetailId(null);
                } else {
                  handleNavigate(target);
                }
              }}
              onPdfDownloaded={(code) =>
                showToast(`Downloaded PDF report for ${code}.`)
              }
            />
          ) : (
            <AdminResultsPage
              results={results}
              onViewResult={(id) => setAdminResultDetailId(id)}
              onExported={(count) =>
                showToast(`Exported ${count} result(s) to CSV.`)
              }
            />
          ))}

        {session.role === 'admin' && page === 'admin-support' && (
          <HelpSupportPage
            session={session}
            tickets={tickets}
            onCreateTicket={handleCreateTicket}
            onUpdateTicket={handleUpdateTicket}
            onDeleteTicket={handleDeleteTicket}
          />
        )}

        {session.role === 'admin' && page === 'admin-settings' && (
          <AdminSettingsPage
            preferences={preferences}
            onSavePreferences={handleSavePreferences}
            onResetDemoData={handleResetDemoData}
          />
        )}

        {session.role === 'admin' && page === 'admin-profile' && (
          <ProfilePage session={session} onSaveProfile={handleSaveProfile} />
        )}

        {/* ==================== STUDENT ROUTES ==================== */}
        {session.role === 'student' && page === 'performance-analytics' && (
          <PerformanceAnalyticsPage
            session={session}
            results={results}
            onViewResult={handleViewResult}
          />
        )}

        {session.role === 'student' &&
          (page === 'student-dashboard' ||
            page === 'available-exams' ||
            page === 'completed-exams' ||
            page === 'upcoming-exams') && (
            <StudentDashboard
              session={session}
              exams={exams}
              questions={questions}
              results={results}
              reminders={reminders}
              notifications={notifications}
              onMarkNotificationRead={handleMarkNotificationRead}
              section={
                page === 'available-exams'
                  ? 'available'
                  : page === 'completed-exams'
                  ? 'completed'
                  : page === 'upcoming-exams'
                  ? 'upcoming'
                  : 'overview'
              }
              onStartExam={handleStartExam}
              onViewResult={handleViewResult}
              onNavigate={handleNavigate}
              onToggleReminder={handleToggleReminder}
              onCancelReminder={handleCancelReminder}
            />
          )}

        {session.role === 'student' && page === 'results' && (
          <ResultsPage
            results={results}
            selectedResultId={selectedResultId}
            onSelectResult={setSelectedResultId}
            onNavigate={handleNavigate}
            studentMeta={{
              department: session.department,
              year: session.year,
            }}
            onPdfDownloaded={(code) =>
              showToast(`Downloaded PDF report for ${code}.`)
            }
          />
        )}

        {session.role === 'student' && page === 'exam-history' && (
          <ExamHistory results={results} onViewResult={handleViewResult} />
        )}

        {session.role === 'student' && page === 'student-syllabus' && (
          <StudentSyllabusPage
            session={session}
            syllabi={syllabi}
            topics={topics}
            onOpenTopics={(sylId) => {
              setTopicsSyllabusFilter(sylId);
              setPage('student-topics');
            }}
          />
        )}

        {session.role === 'student' && page === 'student-topics' && (
          <StudentTopicsPage
            key={topicsSyllabusFilter}
            session={session}
            syllabi={syllabi}
            topics={topics}
            results={results}
            initialSyllabusFilter={topicsSyllabusFilter}
          />
        )}

        {session.role === 'student' && page === 'student-support' && (
          <HelpSupportPage
            session={session}
            tickets={tickets}
            onCreateTicket={handleCreateTicket}
            onUpdateTicket={handleUpdateTicket}
            onDeleteTicket={handleDeleteTicket}
          />
        )}

        {session.role === 'student' && page === 'student-profile' && (
          <ProfilePage session={session} onSaveProfile={handleSaveProfile} />
        )}
      </AppShell>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
