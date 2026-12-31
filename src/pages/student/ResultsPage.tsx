import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  MinusCircle,
  Save,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { AppPage, ExamResultRecord } from '../../types/exam';
import { applyManualEvaluations } from '../../services/examService';
import { ProgressRing } from '../../components/common/ProgressRing';
import { StatusBadge } from '../../components/common/StatusBadge';
import { downloadResultPdf } from '../../services/pdfReportService';

interface ResultsPageProps {
  results: ExamResultRecord[];
  selectedResultId: string | null;
  onSelectResult: (id: string) => void;
  onNavigate: (page: AppPage) => void;
  isAdmin?: boolean;
  onUpdateResult?: (updated: ExamResultRecord, publishedNow: boolean) => void;
  studentMeta?: { department?: string; year?: string };
  onPdfDownloaded?: (fileLabel: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function ResultsPage({
  results,
  selectedResultId,
  onSelectResult,
  onNavigate,
  isAdmin = false,
  onUpdateResult,
  studentMeta,
  onPdfDownloaded,
}: ResultsPageProps) {
  const result =
    results.find((r) => r.id === selectedResultId) ?? results[0] ?? null;

  const [draftGrades, setDraftGrades] = useState<
    Record<string, { marksAwarded: number; staffFeedback: string; evaluated: boolean }>
  >({});

  useEffect(() => {
    if (!result) return;
    const init: Record<
      string,
      { marksAwarded: number; staffFeedback: string; evaluated: boolean }
    > = {};
    result.answers.forEach((a) => {
      const qType = a.questionType ?? 'MCQ';
      if (
        qType === 'Short Answer' ||
        qType === 'Descriptive' ||
        qType === 'Long Answer'
      ) {
        init[a.questionId] = {
          marksAwarded: a.marksAwarded,
          staffFeedback: a.staffFeedback ?? '',
          evaluated: !a.pendingManualReview,
        };
      }
    });
    setDraftGrades(init);
  }, [result]);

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

  const hasWrittenQuestions = result.answers.some((a) => {
    const t = a.questionType ?? 'MCQ';
    return (
      (t === 'Short Answer' || t === 'Descriptive' || t === 'Long Answer') &&
      Boolean(a.selectedText && a.selectedText.trim().length > 0)
    );
  });

  const isPendingEvaluation =
    result.evaluationStatus === 'Pending Evaluation' ||
    result.answers.some((a) => a.pendingManualReview);

  const allWrittenMarkedEvaluated = Object.values(draftGrades).every(
    (g) => g.evaluated
  );

  const passed = result.status === 'Passed';

  const handleSaveEvaluation = (publishNow: boolean) => {
    if (!onUpdateResult) return;
    const updated = applyManualEvaluations(result, draftGrades, publishNow);
    onUpdateResult(updated, updated.evaluationStatus === 'Published' && publishNow);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() =>
              onNavigate(isAdmin ? 'admin-results' : 'student-dashboard')
            }
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0B1F3A] transition-colors cursor-pointer w-fit"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isAdmin ? 'Back to Results' : 'Back to Dashboard'}</span>
          </button>
          {!isAdmin ? (
            <>
              <span className="text-slate-300">·</span>
              <button
                type="button"
                onClick={() => onNavigate('exam-history')}
                className="text-sm font-medium text-[#1D4ED8] hover:text-[#0B1F3A] cursor-pointer"
              >
                Exam History
              </button>
            </>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={result.id}
            onChange={(e) => onSelectResult(e.target.value)}
            aria-label="Select examination result"
            className="px-3.5 py-2 text-sm bg-white border border-[#E2E8F2] rounded-lg text-[#0B1F3A] focus:outline-none focus:border-[#2563EB] max-w-xs sm:max-w-sm"
          >
            {results.map((r) => (
              <option key={r.id} value={r.id}>
                {r.examCode} — {r.studentName} (
                {r.evaluationStatus === 'Pending Evaluation'
                  ? 'Pending Eval'
                  : `${r.percentage}%`}
                )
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

      {/* Pending Manual Evaluation Banner */}
      {isPendingEvaluation ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-amber-900">
            <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {isAdmin
                  ? 'Manual Staff Evaluation Required'
                  : 'Written Responses Awaiting Faculty Evaluation'}
              </p>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                {isAdmin
                  ? 'Review each written response below, award marks using the model answer/rubric, add feedback, mark each item Evaluated, and publish the final result.'
                  : 'Objective items (MCQ, True/False, Fill in the Blanks) are scored automatically. Written answers are NOT AI-graded and remain Pending Evaluation until reviewed and published by faculty.'}
              </p>
            </div>
          </div>
          {isAdmin && onUpdateResult ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSaveEvaluation(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 rounded-lg cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Progress</span>
              </button>
              <button
                type="button"
                disabled={!allWrittenMarkedEvaluated}
                onClick={() => handleSaveEvaluation(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white rounded-lg cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Publish Final Result</span>
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Main Result Summary Card */}
      <section className="bg-white rounded-xl border border-[#E2E8F2] p-6 sm:p-8 flex flex-col md:flex-row items-center md:items-start gap-8">
        <ProgressRing
          percentage={isPendingEvaluation && !isAdmin ? 0 : result.percentage}
          passed={isPendingEvaluation ? true : passed}
        />

        <div className="flex-1 min-w-0 text-center md:text-left space-y-3">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
            {isPendingEvaluation ? (
              <StatusBadge status="Pending Evaluation" />
            ) : (
              <StatusBadge status={result.status} />
            )}
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {result.examCode} · {result.subject}
            </span>
            {result.autoSubmitted ? (
              <span className="text-xs text-amber-700 font-medium">
                {result.autoSubmitReason === 'violations'
                  ? 'Auto-submitted on focus warning limit'
                  : 'Auto-submitted on timer expiry'}
              </span>
            ) : null}
          </div>

          <h2 className="text-2xl font-bold font-display text-[#0B1F3A] leading-tight">
            {result.examTitle}
          </h2>

          <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
            {isPendingEvaluation
              ? `Provisional objective score recorded for ${result.studentName}. Final marks, percentage, and pass/fail status will be calculated once all written answers are evaluated by faculty.`
              : passed
              ? `Congratulations, ${result.studentName}. Achieved ${result.marksObtained} out of ${result.totalMarks} marks (pass mark: ${result.passMarks}).`
              : `Scored ${result.marksObtained} out of ${result.totalMarks} marks. A minimum of ${result.passMarks} marks is required to pass.`}
          </p>

          <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-1 text-xs text-slate-500 pt-1 tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Time taken: {result.timeTakenMinutes} mins
            </span>
            <span>·</span>
            <span>Submitted: {result.submittedAt}</span>
            {result.publishedAt ? (
              <>
                <span>·</span>
                <span>Published: {result.publishedAt}</span>
              </>
            ) : null}
          </div>
        </div>
      </section>

      {/* Tab-Switch Violation Log */}
      {result.tabSwitchViolations && result.tabSwitchViolations.length > 0 ? (
        <section className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Session Focus Monitoring Log (
                {result.violationCount ?? result.tabSwitchViolations.length}
                {result.violationLimit ? ` / ${result.violationLimit}` : ''}{' '}
                alerts)
              </span>
            </div>
            <span className="text-xs text-amber-800">
              Only browser tab/window visibility changes recorded
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {result.tabSwitchViolations.map((vio) => (
              <span
                key={vio.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-amber-200 text-xs text-amber-900 font-mono tabular-nums"
              >
                <span>#{vio.countAtTime}</span>
                <span className="text-amber-700">
                  {vio.reason === 'tab-hidden' ? 'Tab hidden' : 'Window blur'}
                </span>
                <span className="text-slate-500">{vio.timestamp}</span>
              </span>
            ))}
          </div>
        </section>
      ) : null}

      {/* Metrics Breakdown Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-5">
          <p className="text-xs font-medium text-slate-500">
            {isPendingEvaluation ? 'Provisional Marks' : 'Marks Obtained'}
          </p>
          <p className="mt-2 text-2xl font-bold font-display text-[#0B1F3A] tabular-nums">
            {result.marksObtained} / {result.totalMarks}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Pass mark: {result.passMarks}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F2] p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Correct</p>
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
            <p className="text-xs font-medium text-slate-500">Incorrect</p>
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

      {/* Answer Breakdown & Manual Grading */}
      <section className="bg-white rounded-xl border border-[#E2E8F2] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F2] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
              {isAdmin && hasWrittenQuestions
                ? 'Answer Review & Manual Evaluation'
                : 'Performance Summary & Answer Review'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare answers against answer keys, explanations, rubrics, and
              faculty feedback
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#EEF2F7]">
          {result.answers.map((item, idx) => {
            const qType = item.questionType ?? 'MCQ';
            const isObjectiveChoice = qType === 'MCQ' || qType === 'True/False';
            const isWritten =
              qType === 'Short Answer' ||
              qType === 'Descriptive' ||
              qType === 'Long Answer';
            const isCorrect = isObjectiveChoice
              ? item.selectedIndex !== null &&
                item.selectedIndex === item.correctIndex
              : qType === 'Fill in the Blanks'
              ? item.marksAwarded > 0
              : !item.pendingManualReview &&
                item.marksAwarded >= item.maxMarks * 0.5 &&
                item.marksAwarded > 0;
            const isSkipped = isObjectiveChoice
              ? item.selectedIndex === null
              : !(item.selectedText && item.selectedText.trim().length > 0);
            const isPending = Boolean(item.pendingManualReview);
            const draftGrade = draftGrades[item.questionId];

            return (
              <div key={item.questionId} className="p-5 sm:p-6 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500 tabular-nums">
                      Question {idx + 1} · {qType} · {item.topic} ·{' '}
                      <strong className="text-[#0B1F3A]">
                        {isPending
                          ? `Pending / ${item.maxMarks} marks`
                          : `${item.marksAwarded}/${item.maxMarks} marks`}
                      </strong>
                    </p>
                    <p className="text-sm sm:text-base font-medium text-[#0B1F3A]">
                      {item.questionText}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0 px-2.5 py-1 rounded-md ${
                      isPending
                        ? 'bg-amber-50 text-amber-800'
                        : isCorrect
                        ? 'bg-emerald-50 text-emerald-800'
                        : isSkipped
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {isPending ? (
                      <>
                        <Clock className="w-3.5 h-3.5" />
                        <span>Pending Evaluation</span>
                      </>
                    ) : isCorrect ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isWritten ? 'Evaluated' : 'Correct'}</span>
                      </>
                    ) : isSkipped ? (
                      <>
                        <MinusCircle className="w-3.5 h-3.5" />
                        <span>Unanswered</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{isWritten ? 'Evaluated' : 'Incorrect'}</span>
                      </>
                    )}
                  </span>
                </div>

                {qType === 'MCQ' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                    {item.options.map((opt, optIdx) => {
                      const isUserPick = item.selectedIndex === optIdx;
                      const isAnswer = item.correctIndex === optIdx;
                      let style = 'bg-[#F8FAFD] border-[#E2E8F2] text-slate-600';
                      if (isAnswer) {
                        style =
                          'bg-emerald-50 border-emerald-200 text-emerald-900 font-medium';
                      } else if (isUserPick && !isAnswer) {
                        style =
                          'bg-red-50 border-red-200 text-red-800 font-medium';
                      }

                      return (
                        <div
                          key={optIdx}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border ${style}`}
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <span className="font-mono text-xs font-semibold shrink-0 pt-0.5">
                              {OPTION_LETTERS[optIdx]}.
                            </span>
                            <span className="leading-snug break-words">
                              {opt}
                            </span>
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
                ) : (
                  <div className="space-y-2 text-xs">
                    <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg px-3.5 py-2.5 text-slate-700 leading-relaxed whitespace-pre-wrap">
                      <strong className="text-[#0B1F3A]">
                        Student Answer:
                      </strong>{' '}
                      {qType === 'True/False'
                        ? item.selectedIndex === 0
                          ? 'True'
                          : item.selectedIndex === 1
                          ? 'False'
                          : 'Unanswered'
                        : item.selectedText || 'Unanswered'}
                    </div>
                    {isAdmin || !isPendingEvaluation ? (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 text-emerald-900 space-y-1">
                        <p>
                          <strong>Expected / Model Answer:</strong>{' '}
                          {qType === 'True/False'
                            ? item.correctIndex === 0
                              ? 'True'
                              : 'False'
                            : item.modelAnswer || '—'}
                        </p>
                        {item.acceptedAnswers &&
                        item.acceptedAnswers.length > 0 ? (
                          <p>
                            <strong>Accepted Answers:</strong>{' '}
                            {item.acceptedAnswers.join(', ')}
                          </p>
                        ) : null}
                        {item.evaluationPoints &&
                        item.evaluationPoints.length > 0 ? (
                          <p>
                            <strong>Evaluation Points:</strong>{' '}
                            {item.evaluationPoints.join(' · ')}
                          </p>
                        ) : null}
                        {item.markingScheme ? (
                          <p>
                            <strong>Rubric:</strong> {item.markingScheme}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                )}

                {item.explanation ? (
                  <p className="text-xs text-slate-600 bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg px-3.5 py-2">
                    <strong className="text-[#0B1F3A]">Explanation:</strong>{' '}
                    {item.explanation}
                  </p>
                ) : null}

                {/* Staff Feedback visible to Student after publication */}
                {!isAdmin && item.staffFeedback ? (
                  <div className="bg-[#E8F1FC] border border-[#C7DCF8] rounded-lg px-3.5 py-2.5 text-xs text-[#0B1F3A]">
                    <strong>Faculty Feedback:</strong> {item.staffFeedback}
                  </div>
                ) : null}

                {/* Admin Manual Grading Panel for Written Answers */}
                {isAdmin && isWritten && !isSkipped && draftGrade && onUpdateResult ? (
                  <div className="bg-[#F8FAFD] border border-[#C7DCF8] rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1D4ED8]">
                        Staff Evaluation Panel
                      </span>
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B1F3A] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draftGrade.evaluated}
                          onChange={(e) =>
                            setDraftGrades((prev) => ({
                              ...prev,
                              [item.questionId]: {
                                ...prev[item.questionId],
                                evaluated: e.target.checked,
                              },
                            }))
                          }
                          className="w-4 h-4 rounded text-emerald-600"
                        />
                        <span>Mark Evaluated</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Marks (0 – {item.maxMarks})
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={item.maxMarks}
                          step={0.5}
                          value={draftGrade.marksAwarded}
                          onChange={(e) =>
                            setDraftGrades((prev) => ({
                              ...prev,
                              [item.questionId]: {
                                ...prev[item.questionId],
                                marksAwarded: Math.max(
                                  0,
                                  Math.min(
                                    item.maxMarks,
                                    Number(e.target.value) || 0
                                  )
                                ),
                              },
                            }))
                          }
                          className="w-full px-3 py-1.5 text-sm font-mono font-bold border border-[#CBD5E1] rounded-lg bg-white"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Feedback for Student
                        </label>
                        <input
                          type="text"
                          value={draftGrade.staffFeedback}
                          onChange={(e) =>
                            setDraftGrades((prev) => ({
                              ...prev,
                              [item.questionId]: {
                                ...prev[item.questionId],
                                staffFeedback: e.target.value,
                              },
                            }))
                          }
                          placeholder="e.g. Good explanation of normalization steps; include one BCNF example next time."
                          className="w-full px-3 py-1.5 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                        />
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
