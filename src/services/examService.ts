import {
  AnswerDetail,
  ExamRecord,
  ExamResultRecord,
  QuestionRecord,
} from '../types/exam';

/**
 * Service abstraction layer for future Python Flask + MySQL REST API integration.
 * Replace the pure client-side helpers below with fetch() calls to your Flask server:
 *
 *   - GET    /api/students            -> list students
 *   - POST   /api/students            -> add student
 *   - PUT    /api/students/:id        -> update student
 *   - DELETE /api/students/:id        -> delete student
 *   - GET    /api/exams               -> list examinations
 *   - POST   /api/exams               -> create examination
 *   - PUT    /api/exams/:id           -> update examination
 *   - DELETE /api/exams/:id           -> delete examination
 *   - GET    /api/exams/:id/questions -> list MCQ questions
 *   - POST   /api/questions           -> add MCQ question
 *   - PUT    /api/questions/:id       -> update MCQ question
 *   - DELETE /api/questions/:id       -> delete MCQ question
 *   - POST   /api/submissions         -> evaluate answers & save result in MySQL
 *   - GET    /api/results/:studentId  -> retrieve student exam history
 */

export function calculateExamResult(params: {
  exam: ExamRecord;
  questions: QuestionRecord[];
  selectedAnswers: Record<string, number | undefined>;
  studentId: string;
  studentName: string;
  timeTakenMinutes: number;
  autoSubmitted?: boolean;
}): ExamResultRecord {
  const {
    exam,
    questions,
    selectedAnswers,
    studentId,
    studentName,
    timeTakenMinutes,
    autoSubmitted = false,
  } = params;

  let marksObtained = 0;
  let totalMarks = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const answers: AnswerDetail[] = questions.map((q) => {
    const selected = selectedAnswers[q.id];
    const isAnswered = selected !== undefined;
    const isCorrect = isAnswered && selected === q.correctIndex;

    totalMarks += q.marks;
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
      options: q.options,
      selectedIndex: isAnswered ? selected : null,
      correctIndex: q.correctIndex,
      marksAwarded: isCorrect ? q.marks : 0,
      maxMarks: q.marks,
      topic: q.topic,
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
    autoSubmitted,
    answers,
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
