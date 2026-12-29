import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  MinusCircle,
  XCircle,
} from 'lucide-react';
import { AppPage, ExamResultRecord } from '../../types/exam';
import { ProgressRing } from '../../components/common/ProgressRing';
import { StatusBadge } from '../../components/common/StatusBadge';
import { downloadResultPdf } from '../../services/pdfReportService';

interface ResultsPageProps {
  results: ExamResultRecord[];
  selectedResultId: string | null;
  onSelectResult: (id: string) => void;
  onNavigate: (page: AppPage) => void;
  studentMeta?: { department?: string; year?: string };
  onPdfDownloaded?: (fileLabel: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function ResultsPage({
  results,
  selectedResultId,
  onSelectResult,
  onNavigate,
  studentMeta,
  onPdfDownloaded,
}: ResultsPageProps) {
  const result =
    results.find((r) => r.id === selectedResultId) ?? results[0] ?? null;

  if (!result) {
    return (
      <div className="bg-white rounded-xl border border-[#E2E8F2] p-12 text-center space-y-3">
        <p className="text-base font-semibold font-display text-[#0B1F3A]">
          No results available yet
        </p>
        <p className="text-sm text-slate-500">
          Complete an examination from your dashboard to view detailed scores.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('student-dashboard')}
          className="mt-2 px-4 py-2 bg-[#0B1F3A] text-white text-sm font-medium rounded-lg cursor-pointer"
        >
          Go to Dashboard
        </button>
      </div>
    );
  }

  const passed = result.status === 'Passed';

  return (
    <div className="space-y-6">
      {/* Top Bar: Switch Result */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('exam-history')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0B1F3A] transition-colors cursor-pointer w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Exam History</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={result.id}
            onChange={(e) => onSelectResult(e.target.value)}
            aria-label="Select examination result"
            className="px-3.5 py-2 text-sm bg-white border border-[#E2E8F2] rounded-lg text-[#0B1F3A] focus:outline-none focus:border-[#2563EB] max-w-xs sm:max-w-sm"
          >
            {results.map((r) => (
              <option key={r.id} value={r.id}>
                {r.examCode} — {r.examTitle} ({r.percentage}%)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              downloadResultPdf(result, studentMeta);
              onPdfDownloaded?.(result.examCode);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B1F3A] hover:bg-[#1A4070] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {/* Main Result Summary Card */}
      <section className="bg-white rounded-xl border border-[#E2E8F2] p-6 sm:p-8 flex flex-col md:flex-row items-center md:items-start gap-8">
        <ProgressRing percentage={result.percentage} passed={passed} />

        <div className="flex-1 min-w-0 text-center md:text-left space-y-3">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
            <StatusBadge status={result.status} />
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {result.examCode} · {result.subject}
            </span>
            {result.autoSubmitted ? (
              <span className="text-xs text-amber-700 font-medium">
                Auto-submitted on timer expiry
              </span>
            ) : null}
          </div>

          <h2 className="text-2xl font-bold font-display text-[#0B1F3A] leading-tight">
            {result.examTitle}
          </h2>

          <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
            {passed
              ? `Congratulations, ${result.studentName}. You achieved ${result.marksObtained} out of ${result.totalMarks} marks and met the passing threshold of ${result.passMarks} marks.`
              : `You scored ${result.marksObtained} out of ${result.totalMarks} marks. A minimum of ${result.passMarks} marks is required to pass this assessment.`}
          </p>

          <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-1 text-xs text-slate-500 pt-1 tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Time taken: {result.timeTakenMinutes} mins
            </span>
            <span>·</span>
            <span>Submitted: {result.submittedAt}</span>
          </div>
        </div>
      </section>

      {/* Metrics Breakdown Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-5">
          <p className="text-xs font-medium text-slate-500">Marks Obtained</p>
          <p className="mt-2 text-2xl font-bold font-display text-[#0B1F3A] tabular-nums">
            {result.marksObtained} / {result.totalMarks}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Pass mark: {result.passMarks}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F2] p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Correct Answers</p>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold font-display text-emerald-700 tabular-nums">
            {result.correctCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            of {result.totalQuestions} questions
          </p>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F2] p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">
              Incorrect Answers
            </p>
            <XCircle className="w-4 h-4 text-red-600" />
          </div>
          <p className="mt-2 text-2xl font-bold font-display text-red-700 tabular-nums">
            {result.incorrectCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">No negative marking</p>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F2] p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Unanswered</p>
            <MinusCircle className="w-4 h-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold font-display text-slate-700 tabular-nums">
            {result.unansweredCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Skipped items</p>
        </div>
      </div>

      {/* Answer Breakdown */}
      <section className="bg-white rounded-xl border border-[#E2E8F2] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F2] flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
              Performance Summary &amp; Answer Review
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare your selected answers against the correct answer key
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#EEF2F7]">
          {result.answers.map((item, idx) => {
            const isCorrect =
              item.selectedIndex !== null &&
              item.selectedIndex === item.correctIndex;
            const isSkipped = item.selectedIndex === null;

            return (
              <div key={item.questionId} className="p-5 sm:p-6 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500 tabular-nums">
                      Question {idx + 1} · {item.topic} · {item.marksAwarded}/
                      {item.maxMarks} marks
                    </p>
                    <p className="text-sm sm:text-base font-medium text-[#0B1F3A]">
                      {item.questionText}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0 px-2.5 py-1 rounded-md ${
                      isCorrect
                        ? 'bg-emerald-50 text-emerald-800'
                        : isSkipped
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Correct</span>
                      </>
                    ) : isSkipped ? (
                      <>
                        <MinusCircle className="w-3.5 h-3.5" />
                        <span>Unanswered</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Incorrect</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                  {item.options.map((opt, optIdx) => {
                    const isUserPick = item.selectedIndex === optIdx;
                    const isAnswer = item.correctIndex === optIdx;

                    let style = 'bg-[#F8FAFD] border-[#E2E8F2] text-slate-600';
                    if (isAnswer) {
                      style =
                        'bg-emerald-50 border-emerald-200 text-emerald-900 font-medium';
                    } else if (isUserPick && !isAnswer) {
                      style = 'bg-red-50 border-red-200 text-red-800 font-medium';
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border ${style}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-xs font-semibold shrink-0">
                            {OPTION_LETTERS[optIdx]}.
                          </span>
                          <span className="truncate">{opt}</span>
                        </div>
                        {isAnswer ? (
                          <span className="text-[11px] font-medium text-emerald-700 shrink-0">
                            Correct
                          </span>
                        ) : isUserPick ? (
                          <span className="text-[11px] font-medium text-red-700 shrink-0">
                            Your pick
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
