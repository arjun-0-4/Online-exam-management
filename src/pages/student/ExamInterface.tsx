import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flag,
  GraduationCap,
  LogOut,
  RotateCcw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {
  ExamRecord,
  ExamResultRecord,
  ExamViolation,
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
const VIOLATION_COOLDOWN_MS = 1500;

const DIFFICULTY_STYLES: Record<QuestionRecord['difficulty'], string> = {
  Easy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Medium: 'bg-amber-50 text-amber-800 border-amber-200',
  Hard: 'bg-red-50 text-red-700 border-red-200',
};

export function ExamInterface({
  session,
  exam,
  questions,
  onSubmitExam,
  onExit,
}: ExamInterfaceProps) {
  const examDurationSeconds = Math.max(1, exam.durationMinutes) * 60;
  const warningLimit = exam.monitoring?.warningLimit ?? 3;
  const autoSubmitOnViolation = exam.monitoring?.autoSubmitOnViolation ?? true;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | undefined>>(
    {}
  );
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});
  const [markedForReview, setMarkedForReview] = useState<
    Record<string, boolean>
  >({});
  const [secondsLeft, setSecondsLeft] = useState(examDurationSeconds);
  const [violations, setViolations] = useState<ExamViolation[]>([]);
  const [violationWarningOpen, setViolationWarningOpen] = useState(false);
  const [latestViolationReason, setLatestViolationReason] = useState<
    'tab-hidden' | 'window-blur' | null
  >(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [autoSubmitModalOpen, setAutoSubmitModalOpen] = useState(false);
  const [autoSubmitReason, setAutoSubmitReason] = useState<
    'timer' | 'violations'
  >('timer');
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [pendingResult, setPendingResult] = useState<ExamResultRecord | null>(
    null
  );

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  const textAnswersRef = useRef(textAnswers);
  const secondsLeftRef = useRef(secondsLeft);
  const violationsRef = useRef<ExamViolation[]>([]);
  const lastViolationAtRef = useRef<number>(0);
  const blurCheckTimerRef = useRef<number | null>(null);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    textAnswersRef.current = textAnswers;
  }, [textAnswers]);

  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  useEffect(() => {
    violationsRef.current = violations;
  }, [violations]);

  const totalMarks = useMemo(() => {
    const sum = questions.reduce((acc, q) => acc + q.marks, 0);
    return sum > 0 ? sum : exam.totalMarks;
  }, [questions, exam.totalMarks]);

  const passMarks = useMemo(() => {
    const sum = questions.reduce((acc, q) => acc + q.marks, 0);
    return sum > 0 ? Math.ceil(sum * 0.5) : exam.passMarks;
  }, [questions, exam.passMarks]);

  const isQuestionAnswered = useCallback(
    (q: QuestionRecord) => {
      const qType = q.type ?? 'MCQ';
      if (qType === 'MCQ' || qType === 'True/False') {
        return answers[q.id] !== undefined;
      }
      return (textAnswers[q.id] ?? '').trim().length > 0;
    },
    [answers, textAnswers]
  );

  const finalizeExam = useCallback(
    (autoSubmitted: boolean, reason: 'timer' | 'violations' = 'timer') => {
      if (submittedRef.current) return;
      submittedRef.current = true;

      const elapsedSeconds = Math.max(
        0,
        examDurationSeconds - secondsLeftRef.current
      );
      const timeTakenMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

      const result = calculateExamResult({
        exam,
        questions,
        selectedAnswers: answersRef.current,
        textAnswers: textAnswersRef.current,
        studentId: session.id,
        studentName: session.name,
        timeTakenMinutes,
        autoSubmitted,
        autoSubmitReason: autoSubmitted ? reason : undefined,
        tabSwitchViolations: violationsRef.current,
        violationLimit: warningLimit,
      });

      if (autoSubmitted) {
        setConfirmOpen(false);
        setExitConfirmOpen(false);
        setViolationWarningOpen(false);
        setAutoSubmitReason(reason);
        setPendingResult(result);
        setAutoSubmitModalOpen(true);
      } else {
        onSubmitExam(result);
      }
    },
    [exam, examDurationSeconds, onSubmitExam, questions, session.id, session.name, warningLimit]
  );

  const recordViolation = useCallback(
    (reason: 'tab-hidden' | 'window-blur') => {
      if (submittedRef.current || questions.length === 0) return;

      const now = Date.now();
      // Cooldown prevents duplicate counts when both blur & visibilitychange fire for one switch
      if (now - lastViolationAtRef.current < VIOLATION_COOLDOWN_MS) return;
      lastViolationAtRef.current = now;

      const nextCount = violationsRef.current.length + 1;
      const entry: ExamViolation = {
        id: `VIO-${now.toString().slice(-5)}-${nextCount}`,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        reason,
        countAtTime: nextCount,
      };

      const nextList = [...violationsRef.current, entry];
      violationsRef.current = nextList;
      setViolations(nextList);
      setLatestViolationReason(reason);

      if (autoSubmitOnViolation && nextCount >= warningLimit) {
        finalizeExam(true, 'violations');
      } else {
        setViolationWarningOpen(true);
      }
    },
    [autoSubmitOnViolation, finalizeExam, questions.length, warningLimit]
  );

  // Privacy-conscious tab-switch and window-focus monitoring
  useEffect(() => {
    if (questions.length === 0 || autoSubmitModalOpen) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordViolation('tab-hidden');
      }
    };

    const handleWindowBlur = () => {
      // Wait briefly and verify the window genuinely lost focus to avoid false positives
      if (blurCheckTimerRef.current) {
        window.clearTimeout(blurCheckTimerRef.current);
      }
      blurCheckTimerRef.current = window.setTimeout(() => {
        if (!document.hidden && !document.hasFocus() && !submittedRef.current) {
          recordViolation('window-blur');
        }
      }, 200);
    };

    const handleWindowFocus = () => {
      if (blurCheckTimerRef.current) {
        window.clearTimeout(blurCheckTimerRef.current);
        blurCheckTimerRef.current = null;
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      if (blurCheckTimerRef.current) {
        window.clearTimeout(blurCheckTimerRef.current);
      }
    };
  }, [autoSubmitModalOpen, questions.length, recordViolation]);

  // Single interval for accurate 30-minute countdown timer
  useEffect(() => {
    if (questions.length === 0 || autoSubmitModalOpen) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [questions.length, autoSubmitModalOpen]);

  // Auto-submit when timer hits zero
  useEffect(() => {
    if (questions.length === 0) return;
    if (secondsLeft === 0 && !submittedRef.current) {
      finalizeExam(true, 'timer');
    }
  }, [secondsLeft, questions.length, finalizeExam]);

  // Keyboard shortcuts for MCQ navigation (1-4 select, arrows move)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (
        confirmOpen ||
        autoSubmitModalOpen ||
        exitConfirmOpen ||
        violationWarningOpen
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        return;
      }

      const q = questions[currentIndex];
      if (!q) return;
      const qType = q.type ?? 'MCQ';

      if (qType === 'MCQ' && ['1', '2', '3', '4'].includes(e.key)) {
        const optionIdx = Number(e.key) - 1;
        if (optionIdx < q.options.length) {
          setAnswers((prev) => ({
            ...prev,
            [q.id]: optionIdx,
          }));
        }
      } else if (
        qType === 'True/False' &&
        (e.key === '1' || e.key === '2')
      ) {
        setAnswers((prev) => ({
          ...prev,
          [q.id]: Number(e.key) - 1,
        }));
      } else if (
        e.key === 'ArrowRight' &&
        currentIndex < questions.length - 1
      ) {
        setCurrentIndex((i) => i + 1);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        setCurrentIndex((i) => i - 1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    autoSubmitModalOpen,
    confirmOpen,
    currentIndex,
    exitConfirmOpen,
    questions,
    violationWarningOpen,
  ]);

  const stats = useMemo(() => {
    let answered = 0;
    let marked = 0;
    let answeredAndMarked = 0;
    for (const q of questions) {
      const ans = isQuestionAnswered(q);
      const isMarked = Boolean(markedForReview[q.id]);
      if (ans) answered += 1;
      if (isMarked) marked += 1;
      if (ans && isMarked) answeredAndMarked += 1;
    }
    const unanswered = questions.length - answered;
    const progressPct =
      questions.length > 0
        ? Math.round((answered / questions.length) * 100)
        : 0;
    return {
      answered,
      unanswered,
      marked,
      answeredAndMarked,
      progressPct,
    };
  }, [isQuestionAnswered, markedForReview, questions]);

  const timerProgressPct = Math.max(
    0,
    Math.min(100, (secondsLeft / examDurationSeconds) * 100)
  );

  const timerTone =
    secondsLeft <= 60
      ? 'bg-red-50 text-red-700 border-red-200 animate-pulse'
      : secondsLeft <= 300
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-[#E8F1FC] text-[#0B1F3A] border-[#C7DCF8]';

  const timerBarColor =
    secondsLeft <= 60
      ? 'bg-red-500'
      : secondsLeft <= 300
      ? 'bg-amber-400'
      : 'bg-[#38BDF8]';

  const currentQuestion = questions[currentIndex];

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FB] p-6">
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-8 max-w-md w-full text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#E8F1FC] text-[#1D4ED8] flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold font-display text-[#0B1F3A]">
            No approved questions available for this exam
          </h2>
          <p className="text-sm text-slate-500">
            Please return to your dashboard or ask your faculty administrator to
            approve and publish questions for this assessment.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2 bg-[#0B1F3A] hover:bg-[#1A4070] text-white text-sm font-medium rounded-lg cursor-pointer transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const currentType = currentQuestion.type ?? 'MCQ';
  const isMarked = Boolean(markedForReview[currentQuestion.id]);
  const selectedOption = answers[currentQuestion.id];
  const isCurrentAnswered = isQuestionAnswered(currentQuestion);

  const currentStatusBadge = isMarked
    ? {
        label: isCurrentAnswered ? 'Answered & Review' : 'Marked for Review',
        className: 'bg-amber-50 text-amber-800 border-amber-200',
      }
    : isCurrentAnswered
    ? {
        label: 'Answered',
        className: 'bg-[#E8F1FC] text-[#1D4ED8] border-[#C7DCF8]',
      }
    : {
        label: 'Unanswered',
        className: 'bg-slate-100 text-slate-600 border-slate-200',
      };

  const violationBadgeStyle =
    violations.length === 0
      ? 'bg-white/10 border-white/20 text-sky-100'
      : violations.length >= warningLimit - 1
      ? 'bg-red-500/20 border-red-300/50 text-red-100'
      : 'bg-amber-500/20 border-amber-300/50 text-amber-100';

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
      {/* Focused Navy Examination Top Bar */}
      <header className="sticky top-0 z-30 bg-[#0B1F3A] text-white border-b border-white/10 shadow-sm">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span className="w-9 h-9 rounded-lg bg-[#2563EB] flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5 text-white" />
            </span>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold font-display text-white truncate">
                {exam.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-sky-200/85">
                <span className="font-medium text-sky-100">
                  {exam.subject}
                </span>
                <span className="text-white/30">·</span>
                <span className="font-mono tabular-nums">{exam.code}</span>
                <span className="text-white/30 hidden sm:inline">·</span>
                <span className="tabular-nums hidden sm:inline">
                  Total Marks:{' '}
                  <strong className="text-white font-semibold">
                    {totalMarks}
                  </strong>
                </span>
                <span className="text-white/30 hidden md:inline">·</span>
                <span className="hidden md:inline truncate">
                  {session.name} ({session.id})
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Live Tab-Switch Violation Counter */}
            <div
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold tabular-nums ${violationBadgeStyle}`}
              title="Tab switch / focus loss alerts recorded during this session"
            >
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>
                Alerts: {violations.length}/{warningLimit}
              </span>
            </div>

            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono text-sm font-semibold tabular-nums ${timerTone}`}
              aria-live="polite"
              aria-label={`Time remaining: ${formatTimer(secondsLeft)}`}
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span>{formatTimer(secondsLeft)}</span>
            </div>

            <button
              type="button"
              onClick={() => setExitConfirmOpen(true)}
              aria-label="Exit Exam"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-100 border border-white/20 rounded-lg hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>

        <div className="h-1 w-full bg-white/10 overflow-hidden">
          <div
            className={`h-full transition-all duration-1000 ease-linear ${timerBarColor}`}
            style={{ width: `${timerProgressPct}%` }}
          />
        </div>
      </header>

      {/* Mobile Exam Meta + Violation Bar */}
      <div className="sm:hidden bg-white border-b border-[#E2E8F2] px-4 py-2 flex items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
        <span>
          Marks: <strong className="text-[#0B1F3A]">{totalMarks}</strong>
        </span>
        <span>
          Pass: <strong className="text-[#0B1F3A]">{passMarks}</strong>
        </span>
        <span
          className={`inline-flex items-center gap-1 font-semibold ${
            violations.length > 0 ? 'text-amber-700' : 'text-slate-600'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          Alerts: {violations.length}/{warningLimit}
        </span>
      </div>

      {/* Inline Alert Banner if Violations Have Been Logged */}
      {violations.length > 0 ? (
        <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 lg:px-8 py-2">
          <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
            <span className="inline-flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Tab/window switch detected ({violations.length} of {warningLimit}{' '}
              warnings used).
              {autoSubmitOnViolation
                ? ` Reaching ${warningLimit} warnings will automatically submit your exam.`
                : ' Repeated switches are logged for faculty review.'}
            </span>
            <span className="font-mono text-[11px] text-amber-800">
              Last recorded: {violations[violations.length - 1]?.timestamp}
            </span>
          </div>
        </div>
      ) : null}

      {/* Main Split Examination Workspace */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Single Question Panel */}
        <section className="lg:col-span-8 bg-white rounded-2xl border border-[#E2E8F2] shadow-xs p-5 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF2F7]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-bold text-sm sm:text-base text-[#0B1F3A] tabular-nums">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded-md bg-[#F1F5FA] text-[#0B1F3A] border border-[#E2E8F2]">
                {currentType}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-md border ${currentStatusBadge.className}`}
              >
                {currentStatusBadge.label}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded-md border ${
                  DIFFICULTY_STYLES[currentQuestion.difficulty]
                }`}
              >
                {currentQuestion.difficulty}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-medium text-slate-600 bg-[#F8FAFD] border border-[#E2E8F2] rounded-md px-2.5 py-1 tabular-nums">
                {currentQuestion.topic} ·{' '}
                <strong className="text-[#0B1F3A]">
                  {currentQuestion.marks}{' '}
                  {currentQuestion.marks === 1 ? 'mark' : 'marks'}
                </strong>
              </span>

              <button
                type="button"
                aria-pressed={isMarked}
                onClick={() =>
                  setMarkedForReview((prev) => ({
                    ...prev,
                    [currentQuestion.id]: !prev[currentQuestion.id],
                  }))
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  isMarked
                    ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                    : 'bg-white border-[#E2E8F2] text-slate-600 hover:bg-[#F8FAFD] hover:text-[#0B1F3A]'
                }`}
              >
                <Flag className="w-3.5 h-3.5 shrink-0" />
                <span>{isMarked ? 'Marked for Review' : 'Mark for Review'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-base sm:text-lg font-medium text-[#0B1F3A] leading-relaxed">
              {currentQuestion.text}
            </p>
            <p className="text-xs text-slate-500">
              {currentType === 'MCQ'
                ? 'Select one option below.'
                : currentType === 'True/False'
                ? 'Select True or False below.'
                : currentType === 'Fill in the Blanks'
                ? 'Type the exact term or phrase that completes the statement.'
                : 'Write your structured response below (reviewed by faculty after submission).'}
            </p>
          </div>

          {/* Interactive Answer Input Based on Question Type */}
          {currentType === 'MCQ' ? (
            <div
              className="space-y-3"
              role="radiogroup"
              aria-label={`Answer options for question ${currentIndex + 1}`}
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
                    className={`w-full text-left flex items-center justify-between gap-4 px-4 py-3.5 rounded-xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#E8F1FC] border-[#2563EB] text-[#0B1F3A] shadow-xs ring-1 ring-[#2563EB]/20'
                        : 'bg-white border-[#E2E8F2] text-slate-700 hover:border-[#93B9EC] hover:bg-[#F8FAFD]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg font-mono text-sm font-semibold flex items-center justify-center shrink-0 transition-colors ${
                          selected
                            ? 'bg-[#1D4ED8] text-white'
                            : 'bg-[#F1F5FA] text-slate-600 border border-[#E2E8F2]'
                        }`}
                      >
                        {OPTION_LETTERS[optIdx]}
                      </span>
                      <span className="text-sm sm:text-base font-medium leading-snug break-words">
                        {option}
                      </span>
                    </div>

                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                        selected
                          ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                      aria-hidden="true"
                    >
                      {selected ? (
                        <Check className="w-3 h-3 stroke-[3]" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : currentType === 'True/False' ? (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              role="radiogroup"
              aria-label={`True or False for question ${currentIndex + 1}`}
            >
              {(['True', 'False'] as const).map((label, optIdx) => {
                const selected = selectedOption === optIdx;
                return (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [currentQuestion.id]: optIdx,
                      }))
                    }
                    className={`flex items-center justify-between px-5 py-4 rounded-xl border text-base font-semibold transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#E8F1FC] border-[#2563EB] text-[#0B1F3A] ring-1 ring-[#2563EB]/20'
                        : 'bg-white border-[#E2E8F2] text-slate-700 hover:bg-[#F8FAFD]'
                    }`}
                  >
                    <span>{label}</span>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                        selected
                          ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                          : 'border-slate-300'
                      }`}
                    >
                      {selected ? (
                        <Check className="w-3 h-3 stroke-[3]" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : currentType === 'Fill in the Blanks' ? (
            <div>
              <input
                type="text"
                value={textAnswers[currentQuestion.id] ?? ''}
                onChange={(e) =>
                  setTextAnswers((prev) => ({
                    ...prev,
                    [currentQuestion.id]: e.target.value,
                  }))
                }
                placeholder="Type your answer here..."
                className="w-full px-4 py-3 text-sm sm:text-base border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
              />
            </div>
          ) : (
            <div className="space-y-2">
              <textarea
                rows={
                  currentType === 'Long Answer'
                    ? 10
                    : currentType === 'Descriptive'
                    ? 7
                    : 4
                }
                value={textAnswers[currentQuestion.id] ?? ''}
                onChange={(e) =>
                  setTextAnswers((prev) => ({
                    ...prev,
                    [currentQuestion.id]: e.target.value,
                  }))
                }
                placeholder={
                  currentType === 'Long Answer'
                    ? 'Write a detailed structured response with headings, examples, and evaluation...'
                    : currentType === 'Descriptive'
                    ? 'Explain clearly with supporting points and examples...'
                    : 'Write a concise response covering the key points...'
                }
                className="w-full px-4 py-3 text-sm sm:text-base border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 leading-relaxed"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Evaluated manually by faculty after submission (marked{' '}
                  <strong className="text-amber-700">Pending Evaluation</strong>
                  ).
                </span>
                <span className="font-mono tabular-nums">
                  {(textAnswers[currentQuestion.id] ?? '')
                    .trim()
                    ? (textAnswers[currentQuestion.id] ?? '')
                        .trim()
                        .split(/\s+/).length
                    : 0}{' '}
                  words
                </span>
              </div>
            </div>
          )}

          {/* Question Footer Navigation */}
          <div className="pt-5 border-t border-[#EEF2F7] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                disabled={currentIndex === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-[#E2E8F2] rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              {isCurrentAnswered ? (
                <button
                  type="button"
                  onClick={() => {
                    setAnswers((prev) => {
                      const next = { ...prev };
                      delete next[currentQuestion.id];
                      return next;
                    });
                    setTextAnswers((prev) => {
                      const next = { ...prev };
                      delete next[currentQuestion.id];
                      return next;
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-500 hover:text-[#0B1F3A] rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((i) =>
                      Math.min(questions.length - 1, i + 1)
                    )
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
                  <span>Submit Exam</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Right: Question Palette & Monitoring Panel */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
          <div className="bg-white rounded-2xl border border-[#E2E8F2] shadow-xs p-5 space-y-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold font-display text-[#0B1F3A]">
                  Question Palette
                </h2>
                <span className="text-xs font-mono font-semibold text-[#1D4ED8] tabular-nums">
                  {stats.progressPct}% done
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-[#E2E8F2] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#1D4ED8] transition-all duration-300"
                  style={{ width: `${stats.progressPct}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                <span>{exam.subject}</span>
                <span>
                  Total: {totalMarks} marks · Pass: {passMarks}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#E8F1FC] border border-[#C7DCF8] rounded-lg py-2 px-1">
                <p className="text-lg font-bold font-mono text-[#1D4ED8] tabular-nums leading-none">
                  {stats.answered}
                </p>
                <p className="text-[11px] font-medium text-[#0B1F3A] mt-1">
                  Answered
                </p>
              </div>
              <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg py-2 px-1">
                <p className="text-lg font-bold font-mono text-slate-700 tabular-nums leading-none">
                  {stats.unanswered}
                </p>
                <p className="text-[11px] font-medium text-slate-600 mt-1">
                  Unanswered
                </p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-lg py-2 px-1">
                <p className="text-lg font-bold font-mono text-amber-700 tabular-nums leading-none">
                  {stats.marked}
                </p>
                <p className="text-[11px] font-medium text-amber-800 mt-1">
                  Review
                </p>
              </div>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const ans = isQuestionAnswered(q);
                const isFlagged = Boolean(markedForReview[q.id]);

                let tileClass =
                  'bg-[#F8FAFD] border-[#E2E8F2] text-slate-700 hover:bg-[#E8F1FC] hover:border-[#93B9EC]';
                let statusLabel = 'Unanswered';

                if (isFlagged && ans) {
                  tileClass =
                    'bg-amber-50 border-amber-400 text-amber-900 hover:bg-amber-100';
                  statusLabel = 'Answered and marked for review';
                } else if (isFlagged) {
                  tileClass =
                    'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100';
                  statusLabel = 'Marked for review';
                } else if (ans) {
                  tileClass =
                    'bg-[#1D4ED8] border-[#1D4ED8] text-white hover:bg-[#1E40AF]';
                  statusLabel = 'Answered';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Question ${idx + 1}: ${statusLabel}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`relative h-10 rounded-lg border text-sm font-mono font-semibold tabular-nums transition-all cursor-pointer ${tileClass} ${
                      isCurrent ? 'ring-2 ring-[#0B1F3A] ring-offset-1' : ''
                    }`}
                  >
                    {idx + 1}
                    {isFlagged && ans ? (
                      <span
                        className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#1D4ED8] ring-2 ring-white"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#EEF2F7] text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-[#1D4ED8] shrink-0" />
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-[#F8FAFD] border border-[#CBD5E1] shrink-0" />
                <span>Unanswered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-amber-100 border border-amber-300 shrink-0" />
                <span>Review</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="relative w-3.5 h-3.5 rounded bg-amber-100 border border-amber-400 shrink-0">
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#1D4ED8]" />
                </span>
                <span>Answered &amp; Review</span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#EEF2F7] space-y-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#0B1F3A] hover:bg-[#1A4070] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer shadow-xs"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>Submit Exam</span>
              </button>

              <button
                type="button"
                onClick={() => setSecondsLeft(0)}
                className="w-full py-2 px-3 text-xs font-medium text-slate-500 hover:text-[#0B1F3A] hover:bg-[#F1F5FA] rounded-lg transition-colors cursor-pointer"
              >
                Simulate timer expiry (demo)
              </button>
            </div>
          </div>

          {/* Privacy-Conscious Session Monitoring Card */}
          <div className="bg-white rounded-2xl border border-[#E2E8F2] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold font-display text-[#0B1F3A]">
                <Eye className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Focus Monitoring
              </span>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold tabular-nums ${
                  violations.length === 0
                    ? 'bg-emerald-50 text-emerald-700'
                    : violations.length >= warningLimit - 1
                    ? 'bg-red-50 text-red-700'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                {violations.length} / {warningLimit} alerts
              </span>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              This portal detects browser tab switches and window focus loss
              only.{' '}
              <strong className="text-slate-700">
                No screenshots, camera, microphone, or private browsing data
              </strong>{' '}
              are captured.
            </p>

            <div className="text-[11px] text-slate-600 bg-[#F8FAFD] border border-[#EEF2F7] rounded-lg px-3 py-2 flex items-center justify-between gap-2">
              <span>Auto-submit policy</span>
              <span className="font-medium text-[#0B1F3A]">
                {autoSubmitOnViolation
                  ? `At ${warningLimit} warnings`
                  : 'Warning & log only'}
              </span>
            </div>
          </div>
        </aside>
      </main>

      {/* Tab-Switch Warning Modal */}
      <Modal
        open={violationWarningOpen}
        onClose={() => setViolationWarningOpen(false)}
        title="Exam Focus Warning"
        description="Please stay on the examination window during your attempt."
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="space-y-1.5 text-sm text-slate-600">
              <p className="leading-relaxed">
                {latestViolationReason === 'tab-hidden'
                  ? 'You switched away from the examination tab.'
                  : 'The examination window lost focus.'}{' '}
                This event has been logged in your session record.
              </p>
              <p className="font-semibold text-[#0B1F3A] tabular-nums">
                Violation count: {violations.length} of {warningLimit}
              </p>
              {autoSubmitOnViolation ? (
                <p className="text-xs text-red-700">
                  {Math.max(0, warningLimit - violations.length)} warning(s)
                  remaining before automatic submission.
                </p>
              ) : (
                <p className="text-xs text-slate-500">
                  Repeated focus switches are recorded and displayed in your
                  attempt summary.
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setViolationWarningOpen(false)}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg cursor-pointer"
            >
              Return to Exam
            </button>
          </div>
        </div>
      </Modal>

      {/* Submission Confirmation Dialog */}
      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          finalizeExam(false);
        }}
        title="Submit exam now?"
        message="Once submitted, objective answers are evaluated automatically and your result will be recorded."
        confirmLabel="Confirm & Submit"
        cancelLabel="Review Answers"
        details={
          <div className="space-y-3">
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
                <p className="text-[11px] text-slate-500">Review</p>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 bg-white border border-[#E2E8F2] rounded-lg px-3 py-2 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Time remaining
              </span>
              <span className="font-mono font-semibold text-[#0B1F3A]">
                {formatTimer(secondsLeft)}
              </span>
            </div>

            {violations.length > 0 ? (
              <div className="flex items-center justify-between text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                  Tab-switch alerts logged
                </span>
                <span className="font-mono font-semibold">
                  {violations.length}/{warningLimit}
                </span>
              </div>
            ) : null}

            {stats.unanswered > 0 || stats.marked > 0 ? (
              <div className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  You still have{' '}
                  {stats.unanswered > 0
                    ? `${stats.unanswered} unanswered`
                    : ''}
                  {stats.unanswered > 0 && stats.marked > 0 ? ' and ' : ''}
                  {stats.marked > 0
                    ? `${stats.marked} marked for review`
                    : ''}{' '}
                  {stats.unanswered + stats.marked === 1
                    ? 'question'
                    : 'questions'}
                  . You can cancel to review before submitting.
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>
                  All {questions.length} questions answered and ready for
                  submission.
                </span>
              </div>
            )}
          </div>
        }
      />

      {/* Exit Confirmation Dialog */}
      <ConfirmDialog
        open={exitConfirmOpen}
        onClose={() => setExitConfirmOpen(false)}
        onConfirm={onExit}
        title="Leave examination?"
        message="Your current selections and timer progress will not be saved if you exit before submitting."
        confirmLabel="Exit Exam"
        cancelLabel="Stay in Exam"
        tone="danger"
      />

      {/* Auto-Submit Timeout / Violation Modal */}
      <Modal
        open={autoSubmitModalOpen}
        onClose={() => {
          if (pendingResult) onSubmitExam(pendingResult);
        }}
        title={
          autoSubmitReason === 'violations'
            ? 'Auto-Submitted — Focus Warning Limit Reached'
            : 'Time Expired — Auto-Submitted'
        }
        description={
          autoSubmitReason === 'violations'
            ? `Recorded ${violations.length} of ${warningLimit} tab/window switch alerts.`
            : `The ${exam.durationMinutes}-minute countdown timer reached 00:00.`
        }
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {autoSubmitReason === 'violations'
                ? 'Your exam reached the configured tab-switch warning limit and was submitted automatically. Violation details are attached to your report.'
                : 'Your exam has been submitted automatically and graded using the answer key. Click below to view your full performance report.'}
            </p>
          </div>
          {pendingResult ? (
            <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg p-3.5 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Score obtained</span>
                <span className="font-mono font-bold text-[#0B1F3A] tabular-nums">
                  {pendingResult.marksObtained} / {pendingResult.totalMarks} (
                  {pendingResult.percentage}%)
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                <span>
                  {pendingResult.correctCount} correct ·{' '}
                  {pendingResult.incorrectCount} incorrect ·{' '}
                  {pendingResult.unansweredCount} unanswered
                </span>
                <span
                  className={`font-semibold ${
                    pendingResult.status === 'Passed'
                      ? 'text-emerald-700'
                      : 'text-red-700'
                  }`}
                >
                  {pendingResult.status}
                </span>
              </div>
            </div>
          ) : null}
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => {
                if (pendingResult) onSubmitExam(pendingResult);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg cursor-pointer transition-colors"
            >
              <Award className="w-4 h-4" />
              <span>View Results</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
