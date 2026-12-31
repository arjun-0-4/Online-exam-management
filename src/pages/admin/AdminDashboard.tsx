import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  HelpCircle,
  LifeBuoy,
  Plus,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  ActivityItem,
  AppPage,
  ExamRecord,
  ExamResultRecord,
  QuestionRecord,
  StudentRecord,
} from '../../types/exam';
import { CURRENT_ADMIN, PERFORMANCE_DATA } from '../../data/mockData';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PerformanceChart } from './PerformanceChart';

interface AdminDashboardProps {
  students: StudentRecord[];
  exams: ExamRecord[];
  questions: QuestionRecord[];
  results: ExamResultRecord[];
  activities: ActivityItem[];
  onNavigate: (page: AppPage) => void;
  onQuickAction: (action: 'create-exam' | 'add-student' | 'add-question' | 'view-results') => void;
  onManageQuestions?: (examId: string) => void;
}

const ACTIVITY_META: Record<
  ActivityItem['category'],
  { icon: typeof ClipboardList; className: string }
> = {
  submission: {
    icon: Award,
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  },
  exam: {
    icon: ClipboardList,
    className: 'bg-[#E8F1FC] text-[#1D4ED8] border-[#C7DCF8]',
  },
  student: {
    icon: Users,
    className: 'bg-sky-50 text-sky-700 border-sky-200/70',
  },
  question: {
    icon: HelpCircle,
    className: 'bg-amber-50 text-amber-700 border-amber-200/70',
  },
  syllabus: {
    icon: BookOpen,
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
  },
  support: {
    icon: LifeBuoy,
    className: 'bg-rose-50 text-rose-700 border-rose-200/70',
  },
};

export function AdminDashboard({
  students,
  exams,
  questions,
  results,
  activities,
  onNavigate,
  onQuickAction,
  onManageQuestions,
}: AdminDashboardProps) {
  const [scheduleTab, setScheduleTab] = useState<'Upcoming' | 'Active' | 'All'>(
    'Upcoming'
  );

  const activeStudentsCount = useMemo(
    () => students.filter((s) => s.status === 'Active').length,
    [students]
  );

  const activeExamsCount = useMemo(
    () => exams.filter((e) => e.status === 'Active').length,
    [exams]
  );

  const scheduledExamsCount = useMemo(
    () => exams.filter((e) => e.status === 'Scheduled').length,
    [exams]
  );

  const completedExamsCount = useMemo(() => {
    const completedIds = new Set<string>();
    for (const exam of exams) {
      if (exam.status === 'Completed') completedIds.add(exam.id);
    }
    for (const res of results) {
      completedIds.add(res.examId);
    }
    return completedIds.size;
  }, [exams, results]);

  const totalQuestionMarks = useMemo(
    () => questions.reduce((sum, q) => sum + q.marks, 0),
    [questions]
  );

  const avgCohortScore = useMemo(
    () =>
      students.length > 0
        ? Math.round(
            students.reduce((sum, s) => sum + s.avgScore, 0) / students.length
          )
        : 0,
    [students]
  );

  const displayedExams = useMemo(() => {
    if (scheduleTab === 'Upcoming') {
      return exams.filter((e) => e.status === 'Scheduled');
    }
    if (scheduleTab === 'Active') {
      return exams.filter((e) => e.status === 'Active');
    }
    return exams.filter(
      (e) => e.status === 'Scheduled' || e.status === 'Active'
    );
  }, [exams, scheduleTab]);

  const getQuestionCount = (examId: string) =>
    questions.filter((q) => q.examId === examId).length;

  const kpis = [
    {
      label: 'Total Registered Students',
      value: students.length,
      meta: `${activeStudentsCount} active accounts`,
      icon: Users,
      iconClass:
        'bg-[#E8F1FC] text-[#1D4ED8] group-hover:bg-[#0B1F3A] group-hover:text-white',
      onClick: () => onNavigate('students'),
    },
    {
      label: 'Total Examinations',
      value: exams.length,
      meta: `${activeExamsCount} live · ${scheduledExamsCount} upcoming`,
      icon: ClipboardList,
      iconClass:
        'bg-[#E8F1FC] text-[#1D4ED8] group-hover:bg-[#0B1F3A] group-hover:text-white',
      onClick: () => onNavigate('exams'),
    },
    {
      label: 'Total Questions',
      value: questions.length,
      meta: `${totalQuestionMarks} total marks in bank`,
      icon: HelpCircle,
      iconClass:
        'bg-sky-50 text-sky-700 group-hover:bg-sky-700 group-hover:text-white',
      onClick: () => onNavigate('questions'),
    },
    {
      label: 'Total Completed Exams',
      value: completedExamsCount,
      meta: `${results.length} graded submissions`,
      icon: CheckCircle2,
      iconClass:
        'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
      onClick: () => onQuickAction('view-results'),
    },
  ];

  const quickActions = [
    {
      id: 'create-exam' as const,
      label: 'Create Exam',
      description: 'Schedule a new MCQ assessment',
      icon: FilePlus2,
      primary: true,
    },
    {
      id: 'add-student' as const,
      label: 'Add Student',
      description: 'Register a new student record',
      icon: UserPlus,
      primary: false,
    },
    {
      id: 'add-question' as const,
      label: 'Add Questions',
      description: 'Expand the MCQ question bank',
      icon: Plus,
      primary: false,
    },
    {
      id: 'view-results' as const,
      label: 'View Results',
      description: 'Inspect student scores & reports',
      icon: Award,
      primary: false,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Compact Navy Admin Banner */}
      <section className="relative bg-[#0B1F3A] text-white rounded-2xl p-6 sm:p-7 overflow-hidden">
        <div
          className="absolute inset-0 opacity-25 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 20%, #2563EB 0%, transparent 45%), radial-gradient(circle at 12% 95%, #1A4070 0%, transparent 50%)',
          }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 border border-white/15 text-xs font-medium text-sky-100">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span>Exam Controller · {CURRENT_ADMIN.department}</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-white">
              Welcome, {CURRENT_ADMIN.name}
            </h2>
            <p className="text-sm text-sky-100/80 max-w-2xl">
              Oversee student registrations, examination schedules, MCQ question
              banks, and graded performance across Semester IV cohorts.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-center min-w-[96px]">
              <p className="text-xl font-bold font-display text-white tabular-nums leading-none">
                {avgCohortScore}%
              </p>
              <p className="text-[11px] text-sky-200 mt-1">Avg Score</p>
            </div>
            <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-center min-w-[96px]">
              <p className="text-xl font-bold font-display text-white tabular-nums leading-none">
                {activeExamsCount}
              </p>
              <p className="text-[11px] text-sky-200 mt-1">Live Now</p>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Cards Row */}
      <section
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        aria-label="Key examination metrics"
      >
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="text-left bg-white rounded-xl border border-[#E2E8F2] p-5 hover:border-[#2563EB]/50 hover:shadow-sm transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-600 leading-snug">
                  {item.label}
                </p>
                <span
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${item.iconClass}`}
                >
                  <Icon className="w-4.5 h-4.5" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold font-display text-[#0B1F3A] tabular-nums">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {item.meta}
              </p>
            </button>
          );
        })}
      </section>

      {/* Quick Actions */}
      <section
        className="bg-white rounded-xl border border-[#E2E8F2] p-5"
        aria-labelledby="quick-actions-heading"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3
              id="quick-actions-heading"
              className="text-base font-semibold font-display text-[#0B1F3A]"
            >
              Quick Actions
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Common faculty administration workflows
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                onClick={() => onQuickAction(action.id)}
                className={`text-left flex items-center gap-3.5 p-3.5 rounded-xl border transition-all cursor-pointer group ${
                  action.primary
                    ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white hover:bg-[#1A4070] shadow-xs'
                    : 'bg-[#F8FAFD] border-[#E2E8F2] text-[#0B1F3A] hover:bg-[#E8F1FC] hover:border-[#93B9EC]'
                }`}
              >
                <span
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    action.primary
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-white border border-[#E2E8F2] text-[#1D4ED8] group-hover:bg-[#1D4ED8] group-hover:text-white group-hover:border-[#1D4ED8]'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-tight truncate">
                    {action.label}
                  </p>
                  <p
                    className={`text-xs mt-0.5 truncate ${
                      action.primary ? 'text-sky-200/85' : 'text-slate-500'
                    }`}
                  >
                    {action.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Analytics + Recent Examination Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 bg-white rounded-xl border border-[#E2E8F2] p-5 sm:p-6">
          <PerformanceChart data={PERFORMANCE_DATA} />
        </div>

        <section
          className="xl:col-span-5 bg-white rounded-xl border border-[#E2E8F2] p-5 sm:p-6 flex flex-col"
          aria-labelledby="recent-activity-heading"
        >
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3
                id="recent-activity-heading"
                className="text-base font-semibold font-display text-[#0B1F3A]"
              >
                Recent Examination Activity
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Latest submissions, exams, and updates
              </p>
            </div>
            <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-[#F1F5FA] text-slate-600 tabular-nums shrink-0">
              {activities.length}
            </span>
          </div>

          <div className="divide-y divide-[#EEF2F7] flex-1">
            {activities.length === 0 ? (
              <p className="py-10 text-sm text-slate-500 text-center">
                No recent activity recorded yet.
              </p>
            ) : (
              activities.slice(0, 6).map((act) => {
                const meta = ACTIVITY_META[act.category];
                const Icon = meta.icon;
                return (
                  <div
                    key={act.id}
                    className="py-3.5 first:pt-1 last:pb-1 flex items-start gap-3"
                  >
                    <span
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${meta.className}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-[#0B1F3A] leading-snug">
                          {act.title}
                        </p>
                        <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0 tabular-nums pt-0.5">
                          {act.timestamp}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                        {act.subtitle}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-4 pt-3.5 border-t border-[#EEF2F7] flex justify-end">
            <button
              type="button"
              onClick={() => onQuickAction('view-results')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] cursor-pointer whitespace-nowrap"
            >
              <span>View all exam results</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>

      {/* Upcoming Examinations Section */}
      <section
        className="bg-white rounded-xl border border-[#E2E8F2] overflow-hidden"
        aria-labelledby="admin-upcoming-heading"
      >
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#E2E8F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3
              id="admin-upcoming-heading"
              className="text-base font-semibold font-display text-[#0B1F3A]"
            >
              Upcoming Examinations
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Scheduled and active assessments across departments
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#F1F5FA] rounded-lg border border-[#E2E8F2]">
              {(['Upcoming', 'Active', 'All'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setScheduleTab(tab)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    scheduleTab === tab
                      ? 'bg-white text-[#0B1F3A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('exams')}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Manage exams</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-[#F8FAFD] border-b border-[#E2E8F2] text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Examination</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Schedule</th>
                <th className="py-3 px-4 text-right">Duration</th>
                <th className="py-3 px-4 text-right">Questions</th>
                <th className="py-3 px-4 text-right">Marks</th>
                <th className="py-3 px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-sm">
              {displayedExams.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-sm text-slate-500"
                  >
                    No {scheduleTab.toLowerCase()} examinations found.
                  </td>
                </tr>
              ) : (
                displayedExams.map((exam) => {
                  const qCount = getQuestionCount(exam.id);
                  return (
                    <tr
                      key={exam.id}
                      onClick={() => onManageQuestions?.(exam.id)}
                      className="hover:bg-[#F8FAFD] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-6">
                        <p className="font-medium text-[#0B1F3A]">
                          {exam.title}
                        </p>
                        <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                          {exam.code}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {exam.subject}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>
                            {exam.scheduledDate} · {exam.scheduledTime}
                          </span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-700 tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center justify-end gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {exam.durationMinutes} mins
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-700 tabular-nums">
                        {qCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#0B1F3A] tabular-nums whitespace-nowrap">
                        {exam.totalMarks}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <StatusBadge status={exam.status} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
