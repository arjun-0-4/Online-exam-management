import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileCheck2,
  GraduationCap,
  LifeBuoy,
  PlayCircle,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  AppPage,
  ExamRecord,
  ExamReminderRecord,
  ExamResultRecord,
  NotificationItem,
  QuestionRecord,
  UserSession,
} from '../../types/exam';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';

export type StudentDashboardSection =
  | 'overview'
  | 'available'
  | 'completed'
  | 'upcoming';

interface StudentDashboardProps {
  session: UserSession;
  exams: ExamRecord[];
  questions: QuestionRecord[];
  results: ExamResultRecord[];
  reminders: Record<string, ExamReminderRecord>;
  notifications?: NotificationItem[];
  onMarkNotificationRead?: (id: string) => void;
  section?: StudentDashboardSection;
  onStartExam: (exam: ExamRecord) => void;
  onViewResult: (resultId: string) => void;
  onNavigate: (page: AppPage) => void;
  onToggleReminder: (exam: ExamRecord) => void;
  onCancelReminder: (examId: string) => void;
}

interface CompletedExamItem {
  key: string;
  examId: string;
  title: string;
  code: string;
  subject: string;
  completedDate: string;
  durationOrTime: string;
  marksObtained?: number;
  totalMarks: number;
  percentage?: number;
  status?: 'Passed' | 'Failed';
  pendingEvaluation?: boolean;
  resultId?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function parseDateTimestamp(dateStr: string): number {
  const parsed = Date.parse(dateStr);
  if (!Number.isNaN(parsed)) return parsed;
  const dateOnly = dateStr.split(' ')[0];
  const fallback = Date.parse(dateOnly);
  return Number.isNaN(fallback) ? 0 : fallback;
}

function isResultEvaluated(result: ExamResultRecord): boolean {
  if (result.evaluationStatus === 'Pending Evaluation') return false;
  if (result.answers.some((a) => a.pendingManualReview)) return false;
  return true;
}

export function StudentDashboard({
  session,
  exams,
  questions,
  results,
  reminders,
  notifications = [],
  onMarkNotificationRead,
  section = 'overview',
  onStartExam,
  onViewResult,
  onNavigate,
  onToggleReminder,
  onCancelReminder,
}: StudentDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [resultStatusFilter, setResultStatusFilter] = useState<
    'All' | 'Passed' | 'Failed'
  >('All');
  const [instructionExam, setInstructionExam] = useState<ExamRecord | null>(
    null
  );

  useEffect(() => {
    setSearchQuery('');
    setSubjectFilter('All');
    setResultStatusFilter('All');
  }, [section]);

  const completedExamIds = useMemo(
    () => new Set(results.map((r) => r.examId)),
    [results]
  );

  const availableExams = useMemo(
    () =>
      exams.filter((e) => e.status === 'Active' && !completedExamIds.has(e.id)),
    [exams, completedExamIds]
  );

  const upcomingExams = useMemo(
    () => exams.filter((e) => e.status === 'Scheduled'),
    [exams]
  );

  const pendingEvaluationsCount = useMemo(
    () => results.filter((r) => !isResultEvaluated(r)).length,
    [results]
  );

  const latestPublishedResult = useMemo(() => {
    const published = results
      .filter(isResultEvaluated)
      .sort(
        (a, b) =>
          parseDateTimestamp(b.submittedAt) - parseDateTimestamp(a.submittedAt)
      );
    return published[0] ?? null;
  }, [results]);

  const recentAttempts = useMemo(
    () =>
      [...results]
        .sort(
          (a, b) =>
            parseDateTimestamp(b.submittedAt) -
            parseDateTimestamp(a.submittedAt)
        )
        .slice(0, 4),
    [results]
  );

  const studentAnnouncements = useMemo(
    () =>
      notifications
        .filter((n) => n.role === 'student' || n.role === 'all')
        .slice(0, 5),
    [notifications]
  );

  const completedExams: CompletedExamItem[] = useMemo(() => {
    const items: CompletedExamItem[] = results.map((res) => ({
      key: `res-${res.id}`,
      examId: res.examId,
      title: res.examTitle.replace(/\s*\(Completed\)\s*$/i, ''),
      code: res.examCode,
      subject: res.subject,
      completedDate: res.submittedAt,
      durationOrTime: `${res.timeTakenMinutes} mins taken`,
      marksObtained: res.marksObtained,
      totalMarks: res.totalMarks,
      percentage: res.percentage,
      status: res.status,
      pendingEvaluation: !isResultEvaluated(res),
      resultId: res.id,
    }));

    const seenExamIds = new Set(results.map((r) => r.examId));
    for (const exam of exams) {
      if (exam.status === 'Completed' && !seenExamIds.has(exam.id)) {
        items.push({
          key: `exam-${exam.id}`,
          examId: exam.id,
          title: exam.title.replace(/\s*\(Completed\)\s*$/i, ''),
          code: exam.code,
          subject: exam.subject,
          completedDate: exam.scheduledDate,
          durationOrTime: `${exam.durationMinutes} mins`,
          totalMarks: exam.totalMarks,
        });
      }
    }
    return items;
  }, [exams, results]);

  const evaluatedAvgPct = useMemo(() => {
    const pub = results.filter(isResultEvaluated);
    if (pub.length === 0) return 0;
    return Math.round(pub.reduce((s, r) => s + r.percentage, 0) / pub.length);
  }, [results]);

  const getQuestionCount = (examId: string) =>
    questions.filter(
      (q) => q.examId === examId && (q.reviewStatus ?? 'Approved') === 'Approved'
    ).length;

  const availableSubjects = useMemo(
    () => ['All', ...Array.from(new Set(availableExams.map((e) => e.subject)))],
    [availableExams]
  );

  const filteredAvailableExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableExams.filter((exam) => {
      const matchesSubject =
        subjectFilter === 'All' || exam.subject === subjectFilter;
      const matchesQuery =
        !q ||
        exam.title.toLowerCase().includes(q) ||
        exam.code.toLowerCase().includes(q) ||
        exam.subject.toLowerCase().includes(q);
      return matchesSubject && matchesQuery;
    });
  }, [availableExams, searchQuery, subjectFilter]);

  const filteredCompletedExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return completedExams.filter((item) => {
      const matchesStatus =
        resultStatusFilter === 'All' || item.status === resultStatusFilter;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [completedExams, searchQuery, resultStatusFilter]);

  const filteredUpcomingExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return upcomingExams.filter(
      (exam) =>
        !q ||
        exam.title.toLowerCase().includes(q) ||
        exam.code.toLowerCase().includes(q) ||
        exam.subject.toLowerCase().includes(q)
    );
  }, [upcomingExams, searchQuery]);

  const studentYear = session.year ?? 'II Year';
  const studentSemester = session.semester ?? 'Semester IV';
  const studentDepartment =
    session.department || 'Artificial Intelligence and Data Science';
  const initials = getInitials(session.name);
  const currentDateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Pre-exam instructions modal shared by Dashboard & Available Exams
  const instructionModal = (
    <Modal
      open={Boolean(instructionExam)}
      onClose={() => setInstructionExam(null)}
      title="Examination Instructions"
      description={
        instructionExam
          ? `${instructionExam.code} — ${instructionExam.title}`
          : undefined
      }
      size="md"
    >
      {instructionExam ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg p-3">
              <p className="text-[11px] text-slate-500">Duration</p>
              <p className="text-sm font-bold font-mono text-[#0B1F3A] mt-0.5 tabular-nums">
                {instructionExam.durationMinutes} mins
              </p>
            </div>
            <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg p-3">
              <p className="text-[11px] text-slate-500">Questions</p>
              <p className="text-sm font-bold font-mono text-[#0B1F3A] mt-0.5 tabular-nums">
                {getQuestionCount(instructionExam.id)}
              </p>
            </div>
            <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg p-3">
              <p className="text-[11px] text-slate-500">Total Marks</p>
              <p className="text-sm font-bold font-mono text-[#1D4ED8] mt-0.5 tabular-nums">
                {instructionExam.totalMarks}
              </p>
            </div>
            <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg p-3">
              <p className="text-[11px] text-slate-500">Pass Marks</p>
              <p className="text-sm font-bold font-mono text-emerald-700 mt-0.5 tabular-nums">
                {instructionExam.passMarks}
              </p>
            </div>
          </div>

          <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-xl p-4 space-y-2 text-xs text-slate-700 leading-relaxed">
            <p className="font-semibold text-[#0B1F3A]">General Rules</p>
            <p>
              {instructionExam.instructions ||
                instructionExam.description ||
                'Read every question carefully. No negative marking applies to objective questions.'}
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-600 pt-1">
              <li>
                The countdown timer starts immediately once you click{' '}
                <strong>Begin Exam</strong> and auto-submits at 00:00.
              </li>
              <li>
                Use <strong>Mark for Review</strong> and the Question Palette to
                revisit unanswered items before submitting.
              </li>
              <li>
                Do not refresh or leave the examination window during the test.
              </li>
            </ul>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Focus Monitoring Notice:</strong> Tab switches and window
              focus loss are counted (limit:{' '}
              <strong>{instructionExam.monitoring?.warningLimit ?? 3}</strong>{' '}
              alerts). No camera, microphone, or screenshots are captured.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-[#EEF2F7]">
            <button
              type="button"
              onClick={() => setInstructionExam(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-[#E2E8F2] rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                const target = instructionExam;
                setInstructionExam(null);
                onStartExam(target);
              }}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg cursor-pointer"
            >
              <PlayCircle className="w-4 h-4" />
              <span>Begin Exam</span>
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );

  // Reusable card lists for dedicated sub-pages
  const renderAvailableCards = (items: ExamRecord[]) => {
    if (items.length === 0) {
      return (
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-8 sm:p-10 text-center space-y-2">
          <PlayCircle className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-medium text-[#0B1F3A]">
            No available examinations right now
          </p>
          <p className="text-xs text-slate-500">
            {searchQuery || subjectFilter !== 'All'
              ? 'Try clearing your search or subject filter.'
              : 'You have completed all active examinations. Check Upcoming Exams for future schedules.'}
          </p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {items.map((exam) => {
          const qCount = getQuestionCount(exam.id);
          return (
            <article
              key={exam.id}
              className="bg-white rounded-xl border border-[#E2E8F2] p-5 flex flex-col justify-between gap-4 hover:border-[#2563EB]/50 hover:shadow-sm transition-all min-w-0"
            >
              <div className="space-y-3 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-medium text-[#1D4ED8] tabular-nums truncate">
                      {exam.code} · {exam.subject}
                    </p>
                    <h4 className="mt-1 text-base font-semibold font-display text-[#0B1F3A] leading-snug">
                      {exam.title}
                    </h4>
                  </div>
                  <StatusBadge status={exam.status} />
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {exam.description}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600 tabular-nums pt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {exam.durationMinutes} mins
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {qCount} {qCount === 1 ? 'question' : 'questions'}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="font-semibold text-[#0B1F3A]">
                    {exam.totalMarks} marks
                  </span>
                </div>
              </div>

              <div className="pt-3.5 border-t border-[#EEF2F7] flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-500 tabular-nums">
                  Pass mark:{' '}
                  <span className="font-medium text-slate-700">
                    {exam.passMarks}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setInstructionExam(exam)}
                  disabled={qCount === 0}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B1F3A] hover:bg-[#1A4070] disabled:bg-slate-300 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <PlayCircle className="w-4 h-4 shrink-0" />
                  <span>Start Exam</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  const renderCompletedCards = (items: CompletedExamItem[]) => {
    if (items.length === 0) {
      return (
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-8 sm:p-10 text-center space-y-2">
          <FileCheck2 className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-medium text-[#0B1F3A]">
            No completed examinations found
          </p>
          <p className="text-xs text-slate-500">
            Complete an available exam to see it recorded here.
          </p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {items.map((item) => {
          const pct = item.percentage ?? 0;
          const barColor =
            item.status === 'Failed' ? 'bg-red-500' : 'bg-[#1D4ED8]';

          return (
            <article
              key={item.key}
              className="bg-white rounded-xl border border-[#E2E8F2] p-5 flex flex-col justify-between gap-4 hover:border-[#2563EB]/40 transition-colors min-w-0"
            >
              <div className="space-y-3 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-slate-500 tabular-nums truncate">
                      {item.code} · {item.subject}
                    </p>
                    <h4 className="mt-1 text-base font-semibold font-display text-[#0B1F3A] leading-snug">
                      {item.title}
                    </h4>
                  </div>
                  <StatusBadge
                    status={
                      item.pendingEvaluation ? 'Pending Evaluation' : 'Completed'
                    }
                  />
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {item.completedDate}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span>{item.durationOrTime}</span>
                </div>

                {!item.pendingEvaluation && typeof item.percentage === 'number' ? (
                  <div className="bg-[#F8FAFD] border border-[#EEF2F7] rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-600 font-medium">
                        Score:{' '}
                        <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                          {item.marksObtained} / {item.totalMarks}
                        </span>
                      </span>
                      <span className="font-mono font-bold text-[#0B1F3A] tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#E2E8F2] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="pt-3 border-t border-[#EEF2F7] flex items-center justify-between gap-3">
                {item.pendingEvaluation ? (
                  <span className="text-xs text-amber-700 font-medium">
                    Awaiting faculty grade
                  </span>
                ) : item.status ? (
                  <StatusBadge status={item.status} />
                ) : (
                  <span className="text-xs text-slate-500">Graded</span>
                )}

                {item.resultId ? (
                  <button
                    type="button"
                    onClick={() => onViewResult(item.resultId!)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] cursor-pointer whitespace-nowrap"
                  >
                    <Award className="w-3.5 h-3.5 shrink-0" />
                    <span>View Result</span>
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  const renderUpcomingCards = (items: ExamRecord[]) => {
    const activeReminderList = Object.values(reminders);

    return (
      <div className="space-y-5">
        {activeReminderList.length > 0 ? (
          <div className="bg-[#E8F1FC] border border-[#C7DCF8] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                <BellRing className="w-4.5 h-4.5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#0B1F3A]">
                  {activeReminderList.length} saved{' '}
                  {activeReminderList.length === 1 ? 'reminder' : 'reminders'}{' '}
                  active
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Reminders are saved locally in your browser and persist across
                  navigation and page refreshes.
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {items.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E2E8F2] p-8 sm:p-10 text-center space-y-2">
            <CalendarClock className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-[#0B1F3A]">
              No upcoming examinations scheduled
            </p>
            <p className="text-xs text-slate-500">
              New assessment schedules will appear here once published.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {items.map((exam) => {
              const isReminded = Boolean(reminders[exam.id]);
              return (
                <article
                  key={exam.id}
                  className="bg-white rounded-xl border border-[#E2E8F2] p-5 flex flex-col justify-between gap-4 hover:border-[#2563EB]/40 transition-colors min-w-0"
                >
                  <div className="space-y-3 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-mono text-slate-500 tabular-nums truncate">
                          {exam.code} · {exam.subject}
                        </p>
                        <h4 className="mt-1 text-base font-semibold font-display text-[#0B1F3A] leading-snug">
                          {exam.title}
                        </h4>
                      </div>
                      <StatusBadge status={exam.status} />
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {exam.description}
                    </p>

                    <div className="bg-[#F8FAFD] border border-[#EEF2F7] rounded-lg px-3.5 py-2.5 space-y-1.5 text-xs text-slate-600 tabular-nums">
                      <p className="inline-flex items-center gap-2 font-medium text-[#0B1F3A]">
                        <Calendar className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                        <span>
                          {exam.scheduledDate} · {exam.scheduledTime}
                        </span>
                      </p>
                      <p className="inline-flex items-center gap-2 text-slate-500">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {exam.durationMinutes} mins · {exam.totalMarks} marks
                          (Pass: {exam.passMarks})
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EEF2F7] flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      {isReminded ? (
                        <p className="text-xs font-medium text-[#1D4ED8] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Reminder set</span>
                        </p>
                      ) : (
                        <span className="text-xs text-slate-500">
                          Not reminded
                        </span>
                      )}
                    </div>

                    {isReminded ? (
                      <button
                        type="button"
                        onClick={() => onCancelReminder(exam.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border bg-white border-red-200 text-red-700 hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <BellOff className="w-3.5 h-3.5 shrink-0" />
                        <span>Cancel Reminder</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onToggleReminder(exam)}
                        aria-pressed={false}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border bg-[#0B1F3A] border-[#0B1F3A] text-white hover:bg-[#1A4070] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Bell className="w-3.5 h-3.5 shrink-0" />
                        <span>Set Reminder</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // ==================== SIDEBAR SUB-PAGES ====================
  if (section === 'available') {
    return (
      <div className="space-y-5">
        {instructionModal}
        <div className="bg-[#0B1F3A] text-white rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-medium text-sky-200">
              {session.name} · {studentYear} · {studentDepartment}
            </p>
            <h2 className="text-xl sm:text-2xl font-bold font-display text-white">
              Available Examinations
            </h2>
            <p className="text-sm text-sky-100/80">
              Select any live assessment below to review instructions and start.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 border border-white/15 text-sm font-semibold tabular-nums whitespace-nowrap self-start sm:self-center">
            <PlayCircle className="w-4 h-4 text-sky-300" />
            {availableExams.length} Ready
          </span>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by exam title, code, or subject..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {availableSubjects.map((subject) => (
              <button
                key={subject}
                type="button"
                onClick={() => setSubjectFilter(subject)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  subjectFilter === subject
                    ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white'
                    : 'bg-[#F8FAFD] border-[#E2E8F2] text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {subject}
              </button>
            ))}
          </div>
        </div>

        {renderAvailableCards(filteredAvailableExams)}
      </div>
    );
  }

  if (section === 'completed') {
    return (
      <div className="space-y-5">
        <div className="bg-[#0B1F3A] text-white rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-medium text-sky-200">
              {session.name} · {studentYear} · {studentDepartment}
            </p>
            <h2 className="text-xl sm:text-2xl font-bold font-display text-white">
              Completed Examinations
            </h2>
            <p className="text-sm text-sky-100/80">
              Review all submitted assessments, status, and result reports.
            </p>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-center">
            <div className="px-3.5 py-2 rounded-lg bg-white/10 border border-white/15 text-center">
              <p className="text-lg font-bold font-display text-white leading-none tabular-nums">
                {completedExams.length}
              </p>
              <p className="text-[11px] text-sky-200 mt-1">Completed</p>
            </div>
            <div className="px-3.5 py-2 rounded-lg bg-white/10 border border-white/15 text-center">
              <p className="text-lg font-bold font-display text-white leading-none tabular-nums">
                {evaluatedAvgPct}%
              </p>
              <p className="text-[11px] text-sky-200 mt-1">Evaluated Avg</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search completed examinations..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F1F5FA] rounded-lg border border-[#E2E8F2] w-fit">
            {(['All', 'Passed', 'Failed'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setResultStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  resultStatusFilter === tab
                    ? 'bg-white text-[#0B1F3A] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {renderCompletedCards(filteredCompletedExams)}
      </div>
    );
  }

  if (section === 'upcoming') {
    return (
      <div className="space-y-5">
        <div className="bg-[#0B1F3A] text-white rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-medium text-sky-200">
              {session.name} · {studentYear} · {studentDepartment}
            </p>
            <h2 className="text-xl sm:text-2xl font-bold font-display text-white">
              Upcoming Examinations
            </h2>
            <p className="text-sm text-sky-100/80">
              Stay prepared for scheduled assessments and manage persistent
              browser reminders.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 border border-white/15 text-sm font-semibold tabular-nums whitespace-nowrap self-start sm:self-center">
            <CalendarClock className="w-4 h-4 text-sky-300" />
            {upcomingExams.length} Scheduled
          </span>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search upcoming examinations..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB]"
            />
          </div>
        </div>

        {renderUpcomingCards(filteredUpcomingExams)}
      </div>
    );
  }

  // =========================================================================
  // STUDENT DASHBOARD — CLEAN DAILY OVERVIEW (NO ANALYTICAL CHARTS HERE)
  // =========================================================================
  const overviewCards = [
    {
      label: 'Available Examinations',
      value: availableExams.length,
      meta: 'Ready to attempt now',
      icon: PlayCircle,
      iconClass: 'bg-[#E8F1FC] text-[#1D4ED8]',
      onClick: () => onNavigate('available-exams'),
    },
    {
      label: 'Upcoming Examinations',
      value: upcomingExams.length,
      meta: `${Object.keys(reminders).length} reminder(s) set`,
      icon: CalendarClock,
      iconClass: 'bg-sky-50 text-sky-700',
      onClick: () => onNavigate('upcoming-exams'),
    },
    {
      label: 'Completed Examinations',
      value: completedExams.length,
      meta: 'Submitted attempts',
      icon: CheckCircle2,
      iconClass: 'bg-emerald-50 text-emerald-700',
      onClick: () => onNavigate('completed-exams'),
    },
    {
      label: 'Pending Evaluations',
      value: pendingEvaluationsCount,
      meta: 'Written answers awaiting staff',
      icon: Clock,
      iconClass: 'bg-amber-50 text-amber-700',
      onClick: () => onNavigate('results'),
    },
  ];

  const quickActions = [
    {
      label: 'View Available Exams',
      desc: 'Start a live examination',
      icon: PlayCircle,
      page: 'available-exams' as AppPage,
      primary: true,
    },
    {
      label: 'View My Results',
      desc: 'Scores, answers & PDF reports',
      icon: Award,
      page: 'results' as AppPage,
      primary: false,
    },
    {
      label: 'View Syllabus',
      desc: 'Assigned course syllabus',
      icon: BookOpen,
      page: 'student-syllabus' as AppPage,
      primary: false,
    },
    {
      label: 'Open Help & Support',
      desc: 'FAQs & support requests',
      icon: LifeBuoy,
      page: 'student-support' as AppPage,
      primary: false,
    },
  ];

  return (
    <div className="space-y-6">
      {instructionModal}

      {/* Welcome Section */}
      <section className="relative bg-[#0B1F3A] text-white rounded-2xl p-6 sm:p-7 overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 88% 20%, #2563EB 0%, transparent 45%)',
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden bg-[#1A4070] border-2 border-white/20 shrink-0 flex items-center justify-center text-lg font-bold font-display text-white">
              <span>{initials}</span>
              <img
                src={session.avatarUrl}
                alt={session.name}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-medium text-sky-200 inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>{currentDateLabel}</span>
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-white">
                {getGreeting()}, {session.name}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-sky-100/90">
                <span className="font-mono font-semibold text-white bg-white/10 px-2 py-0.5 rounded">
                  Reg: {session.id}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-sky-300" />
                  {studentDepartment}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="w-3.5 h-3.5 text-sky-300" />
                  {studentYear} · {studentSemester}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('performance-analytics')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/15 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer self-start lg:self-center whitespace-nowrap"
          >
            <span>Open Performance Analytics</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Quick Overview Cards */}
      <section
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        aria-label="Daily examination summary"
      >
        {overviewCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="text-left bg-white rounded-xl border border-[#E2E8F2] p-5 hover:border-[#2563EB]/50 hover:shadow-sm transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-600">
                  {card.label}
                </p>
                <span
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${card.iconClass}`}
                >
                  <Icon className="w-4.5 h-4.5" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold font-display text-[#0B1F3A] tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.meta}</p>
            </button>
          );
        })}
      </section>

      {/* Quick Actions */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.label}
              type="button"
              onClick={() => onNavigate(act.page)}
              className={`text-left flex items-center gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                act.primary
                  ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white hover:bg-[#1A4070]'
                  : 'bg-white border-[#E2E8F2] text-[#0B1F3A] hover:border-[#2563EB]/50 hover:bg-[#F8FAFD]'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  act.primary
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#E8F1FC] text-[#1D4ED8]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{act.label}</p>
                <p
                  className={`text-xs truncate ${
                    act.primary ? 'text-sky-200/85' : 'text-slate-500'
                  }`}
                >
                  {act.desc}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Exam Information Row: Available Exams + Upcoming Schedule */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-white rounded-xl border border-[#E2E8F2] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EEF2F7] flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
                Available Examinations
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Start an active examination right away
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('available-exams')}
              className="text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {availableExams.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No active examinations available right now.
            </div>
          ) : (
            <div className="divide-y divide-[#EEF2F7]">
              {availableExams.slice(0, 4).map((exam) => {
                const qCount = getQuestionCount(exam.id);
                return (
                  <div
                    key={exam.id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFD]"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-mono text-[#1D4ED8]">
                        {exam.code} · {exam.subject}
                      </p>
                      <p className="text-sm font-semibold text-[#0B1F3A] truncate">
                        {exam.title}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {exam.durationMinutes} mins · {qCount} questions ·{' '}
                        {exam.totalMarks} marks
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={qCount === 0}
                      onClick={() => setInstructionExam(exam)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0B1F3A] hover:bg-[#1A4070] disabled:bg-slate-300 text-white text-xs font-semibold rounded-lg cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>Start Exam</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="xl:col-span-5 bg-white rounded-xl border border-[#E2E8F2] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EEF2F7] flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
                Upcoming Schedule
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Next scheduled assessments
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('upcoming-exams')}
              className="text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>Reminders</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {upcomingExams.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No upcoming examinations scheduled.
            </div>
          ) : (
            <div className="divide-y divide-[#EEF2F7]">
              {upcomingExams.slice(0, 4).map((exam) => (
                <div key={exam.id} className="p-4 sm:px-5 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B1F3A] truncate">
                        {exam.subject}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {exam.title}
                      </p>
                    </div>
                    {reminders[exam.id] ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E8F1FC] text-[#1D4ED8] text-[10px] font-semibold shrink-0">
                        <BellRing className="w-3 h-3" />
                        Set
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {exam.scheduledDate}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {exam.scheduledTime} · {exam.durationMinutes} mins
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Bottom Row: Latest Result & Activity + Announcements */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-6 space-y-5">
          {/* Latest Published Result Summary */}
          <section className="bg-white rounded-xl border border-[#E2E8F2] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
                Latest Published Result
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('results')}
                className="text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] cursor-pointer"
              >
                All Results
              </button>
            </div>

            {latestPublishedResult ? (
              <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={latestPublishedResult.status} />
                    <span className="text-xs font-mono text-slate-500">
                      {latestPublishedResult.examCode}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#0B1F3A] truncate">
                    {latestPublishedResult.examTitle.replace(
                      /\s*\(Completed\)\s*$/i,
                      ''
                    )}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {latestPublishedResult.subject} ·{' '}
                    {latestPublishedResult.submittedAt}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xl font-bold font-mono text-[#0B1F3A] tabular-nums leading-none">
                      {latestPublishedResult.marksObtained} /{' '}
                      {latestPublishedResult.totalMarks}
                    </p>
                    <p className="text-xs font-semibold text-[#1D4ED8] mt-1 tabular-nums">
                      {latestPublishedResult.percentage}%
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onViewResult(latestPublishedResult.id)}
                    className="text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] cursor-pointer whitespace-nowrap"
                  >
                    View Report →
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 py-4 text-center">
                No published examination results yet.
              </p>
            )}
          </section>

          {/* Recent Exam Activity */}
          <section className="bg-white rounded-xl border border-[#E2E8F2] p-5 space-y-3">
            <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
              Recent Exam Activity
            </h3>
            {recentAttempts.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                No recent activity recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-[#EEF2F7]">
                {recentAttempts.map((res) => {
                  const evaluated = isResultEvaluated(res);
                  return (
                    <div
                      key={res.id}
                      className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#0B1F3A] truncate">
                          {res.examTitle.replace(/\s*\(Completed\)\s*$/i, '')}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {res.subject} · {res.submittedAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onViewResult(res.id)}
                        className="text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        <StatusBadge
                          status={evaluated ? res.status : 'Pending Evaluation'}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Announcements & Notices */}
        <section className="xl:col-span-6 bg-white rounded-xl border border-[#E2E8F2] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EEF2F7] flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
                Announcements &amp; Notices
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Admin notices, schedule updates, and result alerts
              </p>
            </div>
            <Bell className="w-4 h-4 text-[#1D4ED8]" />
          </div>

          {studentAnnouncements.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No announcements at the moment.
            </div>
          ) : (
            <div className="divide-y divide-[#EEF2F7]">
              {studentAnnouncements.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => {
                    onMarkNotificationRead?.(notice.id);
                    if (notice.targetPage) onNavigate(notice.targetPage);
                  }}
                  className={`w-full text-left p-4 sm:px-5 hover:bg-[#F8FAFD] transition-colors cursor-pointer ${
                    notice.read ? 'bg-white' : 'bg-[#E8F1FC]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {!notice.read ? (
                        <span className="w-2 h-2 rounded-full bg-[#2563EB] shrink-0" />
                      ) : null}
                      <p className="text-sm font-semibold text-[#0B1F3A] truncate">
                        {notice.title}
                      </p>
                    </div>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                      {notice.timestamp}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {notice.message}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
