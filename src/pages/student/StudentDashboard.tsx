import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  PlayCircle,
  TrendingUp,
} from 'lucide-react';
import {
  AppPage,
  ExamRecord,
  ExamResultRecord,
  QuestionRecord,
  UserSession,
} from '../../types/exam';
import { StatusBadge } from '../../components/common/StatusBadge';

interface StudentDashboardProps {
  session: UserSession;
  exams: ExamRecord[];
  questions: QuestionRecord[];
  results: ExamResultRecord[];
  onStartExam: (exam: ExamRecord) => void;
  onViewResult: (resultId: string) => void;
  onNavigate: (page: AppPage) => void;
}

export function StudentDashboard({
  session,
  exams,
  questions,
  results,
  onStartExam,
  onViewResult,
  onNavigate,
}: StudentDashboardProps) {
  const availableExams = exams.filter((e) => e.status === 'Active');
  const upcomingExams = exams.filter((e) => e.status === 'Scheduled');
  const avgPercentage =
    results.length > 0
      ? Math.round(
          results.reduce((sum, r) => sum + r.percentage, 0) / results.length
        )
      : 0;

  const getQuestionCount = (examId: string) =>
    questions.filter((q) => q.examId === examId).length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="bg-[#0B1F3A] text-white rounded-xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-sky-200">
            {session.year ?? 'II Year'} · {session.department} · Database Systems
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-white">
            Welcome back, {session.name}
          </h2>
          <p className="text-sm text-sky-100/80 max-w-xl">
            Student ID {session.id}. You have {availableExams.length} active{' '}
            {availableExams.length === 1 ? 'examination' : 'examinations'} ready
            to attempt today.
          </p>
        </div>

        {availableExams[0] ? (
          <button
            type="button"
            onClick={() => onStartExam(availableExams[0])}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PlayCircle className="w-4 h-4" />
            <span>Start Latest Exam</span>
          </button>
        ) : null}
      </section>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-600">
              Available Exams
            </p>
            <PlayCircle className="w-5 h-5 text-[#1D4ED8]" />
          </div>
          <p className="mt-2.5 text-3xl font-bold font-display text-[#0B1F3A] tabular-nums">
            {availableExams.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Open for submission</p>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F2] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-600">
              Completed Exams
            </p>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="mt-2.5 text-3xl font-bold font-display text-[#0B1F3A] tabular-nums">
            {results.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Graded assessments</p>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F2] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-600">Average Score</p>
            <TrendingUp className="w-5 h-5 text-[#1D4ED8]" />
          </div>
          <p className="mt-2.5 text-3xl font-bold font-display text-[#0B1F3A] tabular-nums">
            {avgPercentage}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Cumulative performance</p>
        </div>
      </div>

      {/* Available Examinations */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
            Available Examinations
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {availableExams.length} live
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {availableExams.length === 0 ? (
            <div className="lg:col-span-2 bg-white rounded-xl border border-[#E2E8F2] p-8 text-center text-sm text-slate-500">
              No active examinations right now. Check back later for upcoming
              assessments.
            </div>
          ) : (
            availableExams.map((exam) => {
              const qCount = getQuestionCount(exam.id);
              return (
                <article
                  key={exam.id}
                  className="bg-white rounded-xl border border-[#E2E8F2] p-5 flex flex-col justify-between gap-4 hover:border-[#2563EB]/40 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono text-slate-500 tabular-nums">
                          {exam.code} · {exam.subject}
                        </p>
                        <h4 className="mt-1 text-base font-semibold font-display text-[#0B1F3A]">
                          {exam.title}
                        </h4>
                      </div>
                      <StatusBadge status={exam.status} />
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {exam.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {exam.durationMinutes} mins
                      </span>
                      <span>·</span>
                      <span>{qCount} questions</span>
                      <span>·</span>
                      <span className="font-medium text-[#0B1F3A]">
                        {exam.totalMarks} marks
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EEF2F7] flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500 tabular-nums">
                      Pass mark: {exam.passMarks}
                    </span>
                    <button
                      type="button"
                      onClick={() => onStartExam(exam)}
                      disabled={qCount === 0}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F3A] hover:bg-[#1A4070] disabled:bg-slate-300 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <PlayCircle className="w-4 h-4" />
                      <span>Start Exam</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* Recent Results + Upcoming Exams */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white rounded-xl border border-[#E2E8F2] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F2] flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
              Recent Results
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('exam-history')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#0B1F3A] cursor-pointer whitespace-nowrap"
            >
              <span>View history</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-[#EEF2F7]">
            {results.slice(0, 4).map((res) => (
              <div
                key={res.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFD] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#0B1F3A] truncate">
                    {res.examTitle}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {res.submittedAt} · {res.marksObtained}/{res.totalMarks}{' '}
                    marks ({res.percentage}%)
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <StatusBadge status={res.status} />
                  <button
                    type="button"
                    onClick={() => onViewResult(res.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#0B1F3A] cursor-pointer whitespace-nowrap"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Details</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-5 bg-white rounded-xl border border-[#E2E8F2] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F2]">
            <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
              Upcoming Exams
            </h3>
          </div>
          <div className="divide-y divide-[#EEF2F7]">
            {upcomingExams.length === 0 ? (
              <p className="px-6 py-8 text-sm text-slate-500 text-center">
                No upcoming exams scheduled.
              </p>
            ) : (
              upcomingExams.map((exam) => (
                <div key={exam.id} className="px-6 py-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-[#0B1F3A] leading-snug">
                      {exam.title}
                    </p>
                    <StatusBadge status={exam.status} />
                  </div>
                  <p className="text-xs text-slate-500 inline-flex items-center gap-1.5 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {exam.scheduledDate} at {exam.scheduledTime} ·{' '}
                      {exam.durationMinutes} mins
                    </span>
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
