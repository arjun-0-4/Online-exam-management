import { ExamResultRecord } from '../types/exam';

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportResultsToCsv(
  results: ExamResultRecord[],
  filename = 'OES_Examination_Results.csv'
): void {
  const headers = [
    'Result ID',
    'Exam Code',
    'Exam Title',
    'Subject',
    'Student ID',
    'Student Name',
    'Submitted At',
    'Time Taken (mins)',
    'Marks Obtained',
    'Total Marks',
    'Pass Marks',
    'Percentage (%)',
    'Correct',
    'Incorrect',
    'Unanswered',
    'Status',
    'Auto-Submitted',
    'Tab-Switch Alerts',
  ];

  const rows = results.map((r) => [
    r.id,
    r.examCode,
    r.examTitle,
    r.subject,
    r.studentId,
    r.studentName,
    r.submittedAt,
    r.timeTakenMinutes,
    r.marksObtained,
    r.totalMarks,
    r.passMarks,
    r.percentage,
    r.correctCount,
    r.incorrectCount,
    r.unansweredCount,
    r.status,
    r.autoSubmitted ? r.autoSubmitReason ?? 'yes' : 'no',
    r.violationCount ?? 0,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
