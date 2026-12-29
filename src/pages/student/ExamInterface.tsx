import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  GraduationCap,
  RotateCcw,
  Send,
} from 'lucide-react';
import {
  ExamRecord,
  ExamResultRecord,
  QuestionRecord,
  UserSession,
} from '../../types/exam';
import { calculateExamResult, formatTimer } from '../../services/examService';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Modal } from '../../components/common/Modal';

interface ExamInterfaceProps {
  session: UserSession;
  exam: ExamRecord;
  questions: QuestionRecord[];
  onSubmitExam: (result: ExamResultRecord) => void;
  onExit: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function ExamInterface({
  session,
  exam,
  questions,
  onSubmitExam,
  onExit,
}: ExamInterfaceProps) {
  const initialSeconds = Math.max(60, exam.durationMinutes * 60);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | undefined>>(
    {}
  );
  const [markedForReview, setMarkedForReview] = useState<Record<string, boolean>>(
    {}
  );
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [autoSubmitModalOpen, setAutoSubmitModalOpen] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [pendingResult, setPendingResult] = useState<ExamResultRecord | null>(
    null
  );

  const submittedRef = useRef(false);

  const finalizeExam = useCallback(
    (autoSubmitted: boolean) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      const elapsedSeconds = initialSeconds - secondsLeft;
      const timeTakenMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

      const result = calculateExamResult({
        exam,
        questions,
        selectedAnswers: answers,
        studentId: session.id,
        studentName: session.name,
        timeTakenMinutes,
        autoSubmitted,
      });

      if (autoSubmitted) {
        setConfirmOpen(false);
        setPendingResult(result);
        setAutoSubmitModalOpen(true);
      } else {
        onSubmitExam(result);
      }
    },
    [answers, exam, initialSeconds, onSubmitExam, questions, secondsLeft, session.id, session.name]
  );

  // Countdown Timer
  useEffect(() => {
    if (autoSubmitModalOpen) return;
    if (secondsLeft <= 0) {
      finalizeExam(true);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft, finalizeExam, autoSubmitModalOpen]);

  // Keyboard shortcuts for fast MCQ navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (confirmOpen || autoSubmitModalOpen || exitConfirmOpen) return;
      const q = questions[currentIndex];
      if (!q) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        setAnswers((prev) => ({
          ...prev,
          [q.id]: Number(e.key) - 1,
        }));
      } else if (e.key === 'ArrowRight' && currentIndex < questions.length - 1) {
        setCurrentIndex((i) => i + 1);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        setCurrentIndex((i) => i - 1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [answers, autoSubmitModalOpen, confirmOpen, currentIndex, exitConfirmOpen, questions]);

  const currentQuestion = questions[currentIndex];

  const stats = useMemo(() => {
    let answered = 0;
    let marked = 0;
    for (const q of questions) {
      if (answers[q.id] !== undefined) answered += 1;
      if (markedForReview[q.id]) marked += 1;
    }
    return {
      answered,
      unanswered: questions.length - answered,
      marked,
    };
  }, [answers, markedForReview, questions]);

  const timerTone =
    secondsLeft <= 60
      ? 'bg-red-50 text-red-700 border-red-200'
      : secondsLeft <= 300
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-[#E8F1FC] text-[#0B1F3A] border-[#C7DCF8]';

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FB] p-6">
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-8 max-w-md w-full text-center space-y-4">
          <h2 className="text-lg font-semibold font-display text-[#0B1F3A]">
            No questions available for this exam
          </h2>
          <p className="text-sm text-slate-500">
            Please return to your dashboard or ask your faculty administrator to
            add questions to this assessment.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2 bg-[#0B1F3A] text-white text-sm font-medium rounded-lg cursor-pointer"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const isMarked = Boolean(markedForReview[currentQuestion.id]);
  const selectedOption = answers[currentQuestion.id];

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
      {/* Focused Exam Top Bar */}
      <header className="sticky top-0 z-30 bg-[#0B1F3A] text-white border-b border-white/10">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4 text-white" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold font-display truncate">
                {exam.title}
              </p>
              <p className="text-xs text-sky-200/80 truncate">
                {session.name} · {session.id} · {exam.subject}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono text-sm font-semibold tabular-nums ${timerTone}`}
              aria-live="polite"
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span>{formatTimer(secondsLeft)}</span>
            </div>
            <button
              type="button"
              onClick={() => setExitConfirmOpen(true)}
              className="hidden sm:inline-flex px-3 py-1.5 text-xs font-medium text-sky-100 border border-white/20 rounded-lg hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              Exit Exam
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Question Area */}
        <section className="lg:col-span-8 bg-white rounded-xl border border-[#E2E8F2] p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF2F7]">
            <div className="flex items-center gap-2.5 text-sm">
              <span className="font-display font-bold text-[#0B1F3A] tabular-nums">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-xs text-slate-500">
                {currentQuestion.topic}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="text-xs font-medium text-slate-600 tabular-nums">
                {currentQuestion.marks}{' '}
                {currentQuestion.marks === 1 ? 'mark' : 'marks'}
              </span>
              <button
                type="button"
                onClick={() =>
                  setMarkedForReview((prev) => ({
                    ...prev,
                    [currentQuestion.id]: !prev[currentQuestion.id],
                  }))
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  isMarked
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-white border-[#E2E8F2] text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{isMarked ? 'Marked for Review' : 'Mark for Review'}</span>
              </button>
            </div>
          </div>

          <p className="text-base sm:text-lg font-medium text-[#0B1F3A] leading-relaxed">
            {currentQuestion.text}
          </p>

          <div
            className="space-y-3"
            role="radiogroup"
            aria-label={`Options for question ${currentIndex + 1}`}
          >
            {currentQuestion.options.map((option, optIdx) => {
              const selected = selectedOption === optIdx;
              return (
                <button
                  key={`${currentQuestion.id}-${optIdx}`}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() =>
                    setAnswers((prev) => ({
                      ...prev,
                      [currentQuestion.id]: optIdx,
                    }))
                  }
                  className={`w-full text-left flex items-center gap-4 px-4 py-3.5 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#E8F1FC] border-[#2563EB] text-[#0B1F3A] shadow-sm'
                      : 'bg-white border-[#E2E8F2] text-slate-700 hover:border-[#93B9EC] hover:bg-[#F8FAFD]'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg font-mono text-sm font-semibold flex items-center justify-center shrink-0 transition-colors ${
                      selected
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-[#F1F5FA] text-slate-600 border border-[#E2E8F2]'
                    }`}
                  >
                    {OPTION_LETTERS[optIdx]}
                  </span>
                  <span className="text-sm sm:text-base font-medium leading-snug">
                    {option}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Question Actions Footer */}
          <div className="pt-5 border-t border-[#EEF2F7] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                disabled={currentIndex === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-[#E2E8F2] rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              {selectedOption !== undefined ? (
                <button
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => {
                      const next = { ...prev };
                      delete next[currentQuestion.id];
                      return next;
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-500 hover:text-[#0B1F3A] rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              ) : null}
            </div>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg transition-colors cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Submit Examination</span>
              </button>
            )}
          </div>
        </section>

        {/* Right Question Navigation Panel */}
        <aside className="lg:col-span-4 bg-white rounded-xl border border-[#E2E8F2] p-5 space-y-5 lg:sticky lg:top-22">
          <div>
            <h2 className="text-sm font-semibold font-display text-[#0B1F3A]">
              Question Navigation
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {stats.answered} of {questions.length} answered · {stats.marked}{' '}
              marked for review
            </p>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = answers[q.id] !== undefined;
              const isFlagged = Boolean(markedForReview[q.id]);

              let tileClass =
                'bg-[#F8FAFD] border-[#E2E8F2] text-slate-700 hover:bg-[#E8F1FC]';
              if (isFlagged) {
                tileClass = 'bg-amber-50 border-amber-300 text-amber-800';
              } else if (isAnswered) {
                tileClass = 'bg-[#1D4ED8] border-[#1D4ED8] text-white';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Go to question ${idx + 1}`}
                  className={`h-10 rounded-lg border text-sm font-mono font-semibold tabular-nums transition-all cursor-pointer ${tileClass} ${
                    isCurrent ? 'ring-2 ring-[#0B1F3A] ring-offset-1' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#EEF2F7] text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded bg-[#1D4ED8] shrink-0" />
              <span>Answered ({stats.answered})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded bg-[#F8FAFD] border border-[#CBD5E1] shrink-0" />
              <span>Not Answered ({stats.unanswered})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded bg-amber-100 border border-amber-300 shrink-0" />
              <span>Review ({stats.marked})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded bg-white ring-2 ring-[#0B1F3A] shrink-0" />
              <span>Current</span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#EEF2F7] space-y-2.5">
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#0B1F3A] hover:bg-[#1A4070] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Submit Examination</span>
            </button>

            <button
              type="button"
              onClick={() => setSecondsLeft(0)}
              className="w-full py-2 px-3 text-xs font-medium text-slate-500 hover:text-[#0B1F3A] hover:bg-[#F1F5FA] rounded-lg transition-colors cursor-pointer"
            >
              Simulate timer expiry (demo)
            </button>
          </div>
        </aside>
      </main>

      {/* Submit Confirmation Dialog */}
      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          finalizeExam(false);
        }}
        title="Submit examination?"
        message="Once submitted, your answers will be evaluated immediately and you cannot modify your responses."
        confirmLabel="Confirm & Submit"
        details={
          <div className="grid grid-cols-3 gap-2 text-center bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg p-3">
            <div>
              <p className="text-lg font-bold font-mono text-[#1D4ED8] tabular-nums">
                {stats.answered}
              </p>
              <p className="text-[11px] text-slate-500">Answered</p>
            </div>
            <div>
              <p className="text-lg font-bold font-mono text-slate-700 tabular-nums">
                {stats.unanswered}
              </p>
              <p className="text-[11px] text-slate-500">Unanswered</p>
            </div>
            <div>
              <p className="text-lg font-bold font-mono text-amber-700 tabular-nums">
                {stats.marked}
              </p>
              <p className="text-[11px] text-slate-500">Marked</p>
            </div>
          </div>
        }
      />

      {/* Exit Confirmation */}
      <ConfirmDialog
        open={exitConfirmOpen}
        onClose={() => setExitConfirmOpen(false)}
        onConfirm={onExit}
        title="Leave examination?"
        message="Your current progress in this demo attempt will not be saved if you exit before submitting."
        confirmLabel="Exit Exam"
        tone="danger"
      />

      {/* Auto-Submit Timeout Demo Modal */}
      <Modal
        open={autoSubmitModalOpen}
        onClose={() => {
          if (pendingResult) onSubmitExam(pendingResult);
        }}
        title="Time Expired — Auto-Submitted"
        description="The examination countdown reached 00:00."
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Your responses have been automatically submitted and graded in
              demo mode. You can now review your score and detailed answer
              breakdown.
            </p>
          </div>
          {pendingResult ? (
            <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg p-3.5 flex items-center justify-between text-sm">
              <span className="text-slate-600">Score obtained</span>
              <span className="font-mono font-bold text-[#0B1F3A] tabular-nums">
                {pendingResult.marksObtained} / {pendingResult.totalMarks} (
                {pendingResult.percentage}%)
              </span>
            </div>
          ) : null}
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => {
                if (pendingResult) onSubmitExam(pendingResult);
              }}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg cursor-pointer"
            >
              View Results
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
