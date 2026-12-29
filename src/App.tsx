import { useCallback, useEffect, useState } from 'react';
import {
  ActivityItem,
  AppPage,
  ExamRecord,
  ExamResultRecord,
  QuestionRecord,
  StudentRecord,
  UserRole,
  UserSession,
} from './types/exam';
import {
  ASSETS,
  CURRENT_ADMIN,
  CURRENT_STUDENT,
  INITIAL_ACTIVITY,
  INITIAL_EXAMS,
  INITIAL_QUESTIONS,
  INITIAL_RESULTS,
  INITIAL_STUDENTS,
} from './data/mockData';
import { AppShell } from './components/layout/AppShell';
import { Toast, ToastMessage } from './components/common/Toast';
import { LoginPage } from './pages/LoginPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { StudentManagement } from './pages/admin/StudentManagement';
import { ExamManagement } from './pages/admin/ExamManagement';
import { QuestionManagement } from './pages/admin/QuestionManagement';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { ExamInterface } from './pages/student/ExamInterface';
import { ResultsPage } from './pages/student/ResultsPage';
import { ExamHistory } from './pages/student/ExamHistory';

const PAGE_META: Record<
  Exclude<AppPage, 'login' | 'exam-interface'>,
  { title: string; breadcrumb: string }
> = {
  'admin-dashboard': {
    title: 'Admin Dashboard',
    breadcrumb: 'Admin Portal / Overview',
  },
  students: {
    title: 'Student Management',
    breadcrumb: 'Admin Portal / Students',
  },
  exams: {
    title: 'Exam Management',
    breadcrumb: 'Admin Portal / Examinations',
  },
  questions: {
    title: 'Question Bank',
    breadcrumb: 'Admin Portal / Question Management',
  },
  'student-dashboard': {
    title: 'Student Dashboard',
    breadcrumb: 'Student Portal / Overview',
  },
  results: {
    title: 'Examination Results',
    breadcrumb: 'Student Portal / Results',
  },
  'exam-history': {
    title: 'Exam History',
    breadcrumb: 'Student Portal / History',
  },
};

export default function App() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [page, setPage] = useState<AppPage>('login');

  // Local demo state (ready to be replaced with Flask + MySQL REST API calls)
  const [students, setStudents] = useState<StudentRecord[]>(INITIAL_STUDENTS);
  const [exams, setExams] = useState<ExamRecord[]>(INITIAL_EXAMS);
  const [questions, setQuestions] =
    useState<QuestionRecord[]>(INITIAL_QUESTIONS);
  const [results, setResults] = useState<ExamResultRecord[]>(INITIAL_RESULTS);
  const [activities, setActivities] =
    useState<ActivityItem[]>(INITIAL_ACTIVITY);

  const [activeExam, setActiveExam] = useState<ExamRecord | null>(null);
  const [selectedResultId, setSelectedResultId] = useState<string | null>(
    INITIAL_RESULTS[0]?.id ?? null
  );
  const [questionExamFilter, setQuestionExamFilter] = useState<string>('All');
  const [toast, setToast] = useState<ToastMessage | null>(null);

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
      setActivities((prev) => [
        {
          id: `ACT-${Date.now()}`,
          title,
          subtitle,
          timestamp: 'Just now',
          category,
        },
        ...prev,
      ]);
    },
    []
  );

  const handleLogin = (role: UserRole, email: string) => {
    if (role === 'admin') {
      setSession({
        role: 'admin',
        id: CURRENT_ADMIN.id,
        name: CURRENT_ADMIN.name,
        email,
        department: CURRENT_ADMIN.department,
        avatarUrl: ASSETS.adminAvatar,
      });
      setPage('admin-dashboard');
      showToast('Signed in to the Admin Portal.');
    } else {
      setSession({
        role: 'student',
        id: CURRENT_STUDENT.id,
        name: CURRENT_STUDENT.name,
        email,
        department: CURRENT_STUDENT.department,
        year: CURRENT_STUDENT.year,
        avatarUrl: ASSETS.studentAvatar,
      });
      setPage('student-dashboard');
      showToast(`Welcome back, ${CURRENT_STUDENT.name}.`);
    }
  };

  const handleLogout = () => {
    setSession(null);
    setActiveExam(null);
    setPage('login');
  };

  // Admin CRUD Handlers
  const handleAddStudent = (student: StudentRecord) => {
    setStudents((prev) => [student, ...prev]);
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
    showToast(`Updated record for ${student.name}.`);
  };

  const handleDeleteStudent = (id: string) => {
    const target = students.find((s) => s.id === id);
    setStudents((prev) => prev.filter((item) => item.id !== id));
    showToast(`Removed ${target?.name ?? 'student'} from roster.`, 'info');
  };

  const handleAddExam = (exam: ExamRecord) => {
    setExams((prev) => [exam, ...prev]);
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
    showToast(`Updated examination "${exam.title}".`);
  };

  const handleDeleteExam = (id: string) => {
    const target = exams.find((e) => e.id === id);
    setExams((prev) => prev.filter((item) => item.id !== id));
    showToast(`Deleted "${target?.title ?? 'examination'}".`, 'info');
  };

  const handleAddQuestion = (question: QuestionRecord) => {
    setQuestions((prev) => [question, ...prev]);
    addActivity(
      'New MCQ added to question bank',
      `${question.topic} · ${question.marks} marks`,
      'question'
    );
    showToast('Added MCQ question to the bank.');
  };

  const handleUpdateQuestion = (question: QuestionRecord) => {
    setQuestions((prev) =>
      prev.map((item) => (item.id === question.id ? question : item))
    );
    showToast('Updated MCQ question.');
  };

  const handleDeleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((item) => item.id !== id));
    showToast('Deleted MCQ question.', 'info');
  };

  // Student Exam Flow
  const handleStartExam = (exam: ExamRecord) => {
    setActiveExam(exam);
    setPage('exam-interface');
  };

  const handleSubmitExam = (result: ExamResultRecord) => {
    setResults((prev) => [result, ...prev]);
    setSelectedResultId(result.id);
    setActiveExam(null);
    setPage('results');
    addActivity(
      `${result.studentName} submitted ${result.examTitle}`,
      `Scored ${result.marksObtained}/${result.totalMarks} (${result.percentage}%)`,
      'submission'
    );
    showToast(
      result.autoSubmitted
        ? 'Time expired — exam auto-submitted.'
        : 'Examination submitted successfully.'
    );
  };

  const handleViewResult = (resultId: string) => {
    setSelectedResultId(resultId);
    setPage('results');
  };

  const handleNavigate = (nextPage: AppPage) => {
    if (nextPage === 'questions') {
      setQuestionExamFilter('All');
    }
    setPage(nextPage);
  };

  const handleManageQuestionsForExam = (examId: string) => {
    setQuestionExamFilter(examId);
    setPage('questions');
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

  // Distraction-Free Examination Interface
  if (page === 'exam-interface' && activeExam) {
    const examQuestions = questions.filter((q) => q.examId === activeExam.id);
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

  return (
    <>
      <AppShell
        session={session}
        activePage={page}
        pageTitle={meta.title}
        breadcrumb={meta.breadcrumb}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
      >
        {page === 'admin-dashboard' && (
          <AdminDashboard
            students={students}
            exams={exams}
            questions={questions}
            activities={activities}
            onNavigate={handleNavigate}
          />
        )}

        {page === 'students' && (
          <StudentManagement
            students={students}
            onAddStudent={handleAddStudent}
            onUpdateStudent={handleUpdateStudent}
            onDeleteStudent={handleDeleteStudent}
          />
        )}

        {page === 'exams' && (
          <ExamManagement
            exams={exams}
            questions={questions}
            onAddExam={handleAddExam}
            onUpdateExam={handleUpdateExam}
            onDeleteExam={handleDeleteExam}
            onManageQuestions={handleManageQuestionsForExam}
          />
        )}

        {page === 'questions' && (
          <QuestionManagement
            key={questionExamFilter}
            exams={exams}
            questions={questions}
            results={results}
            selectedExamId={questionExamFilter}
            onAddQuestion={handleAddQuestion}
            onUpdateQuestion={handleUpdateQuestion}
            onDeleteQuestion={handleDeleteQuestion}
          />
        )}

        {page === 'student-dashboard' && (
          <StudentDashboard
            session={session}
            exams={exams}
            questions={questions}
            results={results}
            onStartExam={handleStartExam}
            onViewResult={handleViewResult}
            onNavigate={handleNavigate}
          />
        )}

        {page === 'results' && (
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

        {page === 'exam-history' && (
          <ExamHistory results={results} onViewResult={handleViewResult} />
        )}
      </AppShell>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
