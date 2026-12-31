import {
  AnswerDetail,
  ExamRecord,
  ExamResultRecord,
  ExamViolation,
  QuestionRecord,
} from '../types/exam';

/**
 * Service abstraction layer for future Python Flask + MySQL REST API integration.
 */

function normalizeAnswerText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,;:!?]+$/, '');
}

export function calculateExamResult(params: {
  exam: ExamRecord;
  questions: QuestionRecord[];
  selectedAnswers: Record<string, number | undefined>;
  textAnswers?: Record<string, string>;
  studentId: string;
  studentName: string;
  timeTakenMinutes: number;
  autoSubmitted?: boolean;
  autoSubmitReason?: 'timer' | 'violations';
  tabSwitchViolations?: ExamViolation[];
  violationLimit?: number;
}): ExamResultRecord {
  const {
    exam,
    questions,
    selectedAnswers,
    textAnswers = {},
    studentId,
    studentName,
    timeTakenMinutes,
    autoSubmitted = false,
    autoSubmitReason,
    tabSwitchViolations = [],
    violationLimit,
  } = params;

  let marksObtained = 0;
  let totalMarks = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let hasPendingManualReview = false;

  const answers: AnswerDetail[] = questions.map((q) => {
    const qType = q.type ?? 'MCQ';
    totalMarks += q.marks;

    if (qType === 'MCQ' || qType === 'True/False') {
      const selected = selectedAnswers[q.id];
      const isAnswered = selected !== undefined;
      const isCorrect = isAnswered && selected === q.correctIndex;

      if (!isAnswered) {
        unansweredCount += 1;
      } else if (isCorrect) {
        correctCount += 1;
        marksObtained += q.marks;
      } else {
        incorrectCount += 1;
      }

      return {
        questionId: q.id,
        questionText: q.text,
        questionType: qType,
        options: q.options,
        selectedIndex: isAnswered ? selected : null,
        correctIndex: q.correctIndex,
        modelAnswer: q.modelAnswer,
        explanation: q.explanation,
        marksAwarded: isCorrect ? q.marks : 0,
        maxMarks: q.marks,
        topic: q.topic,
      };
    }

    // Fill in the Blanks: auto-checked using modelAnswer & acceptedAnswers
    const rawText = (textAnswers[q.id] ?? '').trim();
    const isAnswered = rawText.length > 0;

    if (qType === 'Fill in the Blanks') {
      const candidates = [
        ...(q.modelAnswer ? [q.modelAnswer] : []),
        ...(q.acceptedAnswers ?? []),
      ]
        .map(normalizeAnswerText)
        .filter(Boolean);

      const normalizedUser = normalizeAnswerText(rawText);
      const isCorrect =
        isAnswered && candidates.length > 0 && candidates.includes(normalizedUser);

      if (!isAnswered) {
        unansweredCount += 1;
      } else if (isCorrect) {
        correctCount += 1;
        marksAwardedSafe(q.marks);
      } else {
        incorrectCount += 1;
      }

      function marksAwardedSafe(m: number) {
        marksObtained += m;
      }

      return {
        questionId: q.id,
        questionText: q.text,
        questionType: qType,
        options: q.options,
        selectedIndex: null,
        selectedText: rawText,
        correctIndex: q.correctIndex,
        modelAnswer: q.modelAnswer,
        acceptedAnswers: q.acceptedAnswers,
        explanation: q.explanation,
        marksAwarded: isCorrect ? q.marks : 0,
        maxMarks: q.marks,
        topic: q.topic,
      };
    }

    // Written answers (Short Answer, Descriptive, Long Answer):
    // NEVER fake-evaluated by AI — flagged for manual staff evaluation if answered.
    if (!isAnswered) {
      unansweredCount += 1;
    } else {
      hasPendingManualReview = true;
    }

    return {
      questionId: q.id,
      questionText: q.text,
      questionType: qType,
      options: q.options,
      selectedIndex: null,
      selectedText: rawText,
      correctIndex: q.correctIndex,
      modelAnswer: q.modelAnswer,
      evaluationPoints: q.evaluationPoints,
      markingScheme: q.markingScheme,
      marksAwarded: 0,
      maxMarks: q.marks,
      topic: q.topic,
      pendingManualReview: isAnswered,
    };
  });

  const effectiveTotal = totalMarks > 0 ? totalMarks : exam.totalMarks;
  const effectivePassMarks =
    totalMarks > 0 ? Math.ceil(totalMarks * 0.5) : exam.passMarks;
  const percentage =
    effectiveTotal > 0 ? Math.round((marksObtained / effectiveTotal) * 100) : 0;

  const now = new Date();
  const submittedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')} ${now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;

  return {
    id: `RES-${Date.now().toString().slice(-5)}`,
    examId: exam.id,
    examTitle: exam.title,
    examCode: exam.code,
    subject: exam.subject,
    studentId,
    studentName,
    submittedAt,
    publishedAt: hasPendingManualReview ? undefined : submittedAt,
    timeTakenMinutes: Math.max(1, timeTakenMinutes),
    totalMarks: effectiveTotal,
    marksObtained,
    passMarks: effectivePassMarks,
    correctCount,
    incorrectCount,
    unansweredCount,
    totalQuestions: questions.length,
    percentage,
    status: marksObtained >= effectivePassMarks ? 'Passed' : 'Failed',
    evaluationStatus: hasPendingManualReview ? 'Pending Evaluation' : 'Published',
    autoSubmitted,
    autoSubmitReason: autoSubmitted ? autoSubmitReason ?? 'timer' : undefined,
    violationCount: tabSwitchViolations.length,
    violationLimit,
    tabSwitchViolations,
    answers,
  };
}

export function applyManualEvaluations(
  result: ExamResultRecord,
  evaluations: Record<
    string,
    { marksAwarded: number; staffFeedback: string; evaluated: boolean }
  >,
  publishNow: boolean
): ExamResultRecord {
  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')} ${now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;

  const updatedAnswers: AnswerDetail[] = result.answers.map((ans) => {
    const patch = evaluations[ans.questionId];
    if (!patch) return ans;
    const clampedMarks = Math.max(
      0,
      Math.min(ans.maxMarks, Number(patch.marksAwarded) || 0)
    );
    return {
      ...ans,
      marksAwarded: clampedMarks,
      staffFeedback: patch.staffFeedback.trim() || undefined,
      pendingManualReview: !patch.evaluated,
      evaluatedAt: patch.evaluated ? stamp : ans.evaluatedAt,
    };
  });

  const stillPending = updatedAnswers.some((a) => a.pendingManualReview);
  const marksObtained = updatedAnswers.reduce(
    (sum, a) => sum + a.marksAwarded,
    0
  );
  const percentage =
    result.totalMarks > 0
      ? Math.round((marksObtained / result.totalMarks) * 100)
      : 0;

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  updatedAnswers.forEach((a) => {
    const qType = a.questionType ?? 'MCQ';
    const isChoice = qType === 'MCQ' || qType === 'True/False';
    const isBlank = isChoice
      ? a.selectedIndex === null
      : !(a.selectedText && a.selectedText.trim().length > 0);
    if (isBlank) {
      unansweredCount += 1;
    } else if (a.pendingManualReview) {
      // pending manual grading
    } else if (a.marksAwarded >= a.maxMarks * 0.5 && a.marksAwarded > 0) {
      correctCount += 1;
    } else {
      incorrectCount += 1;
    }
  });

  const shouldPublish = !stillPending && publishNow;

  return {
    ...result,
    answers: updatedAnswers,
    marksObtained,
    percentage,
    correctCount,
    incorrectCount,
    unansweredCount,
    status: marksObtained >= result.passMarks ? 'Passed' : 'Failed',
    evaluationStatus: shouldPublish ? 'Published' : stillPending ? 'Pending Evaluation' : result.evaluationStatus ?? 'Pending Evaluation',
    publishedAt: shouldPublish ? stamp : result.publishedAt,
  };
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function generateId(prefix: string): string {
  const num = Math.floor(100 + Math.random() * 899);
  return `${prefix}-${num}`;
}
