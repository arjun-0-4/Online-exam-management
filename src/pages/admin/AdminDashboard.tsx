import {
  ArrowRight,
  Calendar,
  ClipboardList,
  HelpCircle,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  ActivityItem,
  AppPage,
  ExamRecord,
  QuestionRecord,
  StudentRecord,
} from '../../types/exam';
import { PERFORMANCE_DATA } from '../../data/mockData';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PerformanceChart } from './PerformanceChart';

interface AdminDashboardProps {
  students: StudentRecord[];
  exams: ExamRecord[];
  questions: QuestionRecord[];
  activities: ActivityItem[];
  onNavigate: (page: AppPage) => void;
}

export function AdminDashboard({
  students,
  exams,
  questions,
  activities,
  onNavigate,
}: AdminDashboardProps) {
  const avgScore =
    students.length > 0
      ? Math.round(
          students.reduce((sum, s) => sum + s.avgScore, 0) / students.length
        )
      : 0;

  const upcomingExams = exams
    .filter((e) => e.status === 'Scheduled' || e.status === 'Active')
    .slice(0, 4);

  const kpis = [
    {
      label: 'Total Students',
      value: students.length,
      meta: `${students.filter((s) => s.status === 'Active').length} active accounts`,
      icon: Users,
      page: 'students' as AppPage,
    },
    {
      label: 'Total Examinations',
      value: exams.length,
      meta: `${exams.filter((e) => e.status === 'Active').length} live now`,
      icon: ClipboardList,
      page: 'exams' as AppPage,
    },
    {
      label: 'Total Questions',
      value: questions.length,
      meta: 'MCQ question bank',
      icon: HelpCircle,
      page: 'questions' as AppPage,
    },
    {
      label: 'Average Score',
      value: `${avgScore}%`,
      meta: 'Across all cohorts',
      icon: TrendingUp,
      page: 'exams' as AppPage,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.page)}
              className="text-left bg-white rounded-xl border border-[#E2E8F2] p-5 hover:border-[#2563EB]/40 hover:shadow-sm transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-600">
                  {item.label}
                </p>
                <span className="w-9 h-9 rounded-lg bg-[#E8F1FC] text-[#1D4ED8] flex items-center justify-center shrink-0 group-hover:bg-[#0B1F3A] group-hover:text-white transition-colors">
                  <Icon className="w-4.5 h-4.5" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold font-display text-[#0B1F3A] tabular-nums">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{item.meta}</p>
            </button>
          );
        })}
      </div>

      {/* Main Analytics + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 bg-white rounded-xl border border-[#E2E8F2] p-6">
          <PerformanceChart data={PERFORMANCE_DATA} />
        </div>

        <div className="xl:col-span-5 bg-white rounded-xl border border-[#E2E8F2] p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-semibold font-display text-[#0B1F3A]">
              Recent Activity
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {activities.length} updates
            </span>
          </div>

          <div className="divide-y divide-[#EEF2F7] flex-1">
            {activities.slice(0, 5).map((act) => (
              <div key={act.id} className="py-3.5 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-[#0B1F3A] leading-snug">
                    {act.title}
                  </p>
                  <span className="text-xs text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                    {act.timestamp}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{act.subtitle}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Upcoming & Active Examinations */}
      <div className="bg-white rounded-xl border border-[#E2E8F2] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E2E8F2] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold font-display text-[#0B1F3A]">
              Active &amp; Upcoming Examinations
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Scheduled assessments for Database Systems and related subjects
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('exams')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Manage all exams</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-[#F8FAFD] border-b border-[#E2E8F2] text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Examination</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Schedule</th>
                <th className="py-3 px-4 text-right">Duration</th>
                <th className="py-3 px-4 text-right">Marks</th>
                <th className="py-3 px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-sm">
              {upcomingExams.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-sm text-slate-500"
                  >
                    No upcoming examinations scheduled.
                  </td>
                </tr>
              ) : (
                upcomingExams.map((exam) => (
                  <tr
                    key={exam.id}
                    className="hover:bg-[#F8FAFD] transition-colors"
                  >
                    <td className="py-3.5 px-6">
                      <p className="font-medium text-[#0B1F3A]">{exam.title}</p>
                      <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                        {exam.code}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {exam.subject}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {exam.scheduledDate} · {exam.scheduledTime}
                        </span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700 tabular-nums whitespace-nowrap">
                      {exam.durationMinutes} mins
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-[#0B1F3A] tabular-nums whitespace-nowrap">
                      {exam.totalMarks}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <StatusBadge status={exam.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
