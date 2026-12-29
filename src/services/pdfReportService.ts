import { jsPDF } from 'jspdf';
import { ExamResultRecord } from '../types/exam';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const COLORS = {
  navy: [11, 31, 58] as [number, number, number],
  royal: [37, 99, 235] as [number, number, number],
  skySoft: [232, 241, 252] as [number, number, number],
  slate900: [15, 30, 54] as [number, number, number],
  slate600: [71, 85, 105] as [number, number, number],
  slate400: [148, 163, 184] as [number, number, number],
  border: [226, 232, 242] as [number, number, number],
  surface: [248, 250, 253] as [number, number, number],
  greenBg: [236, 253, 245] as [number, number, number],
  greenText: [6, 95, 70] as [number, number, number],
  redBg: [254, 242, 242] as [number, number, number],
  redText: [185, 28, 28] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
};

export function downloadResultPdf(
  result: ExamResultRecord,
  studentMeta?: { department?: string; year?: string }
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  const passed = result.status === 'Passed';
  let y = 0;

  // Top Navy Header Banner
  doc.setFillColor(...COLORS.navy);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setFillColor(...COLORS.royal);
  doc.rect(0, 34, pageWidth, 1.5, 'F');

  doc.setTextColor(...COLORS.white);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('Online Examination System', margin, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(191, 219, 254);
  doc.text(
    'Official Examination Result Report  |  Department of Artificial Intelligence and Data Science',
    margin,
    23
  );
  doc.text(`Report ID: ${result.id}`, pageWidth - margin, 15, {
    align: 'right',
  });
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth - margin, 23, {
    align: 'right',
  });

  y = 44;

  // Exam Title
  doc.setTextColor(...COLORS.navy);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  const titleLines = doc.splitTextToSize(result.examTitle, contentWidth - 36);
  doc.text(titleLines, margin, y);

  // Pass / Fail Badge
  const badgeW = 28;
  const badgeH = 8;
  const badgeX = pageWidth - margin - badgeW;
  doc.setFillColor(...(passed ? COLORS.greenBg : COLORS.redBg));
  doc.roundedRect(badgeX, y - 5.5, badgeW, badgeH, 2, 2, 'F');
  doc.setTextColor(...(passed ? COLORS.greenText : COLORS.redText));
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(result.status.toUpperCase(), badgeX + badgeW / 2, y - 0.3, {
    align: 'center',
  });

  y += Math.max(1, titleLines.length) * 6 + 1;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.slate600);
  doc.text(
    `${result.examCode}  ·  ${result.subject}${
      result.autoSubmitted ? '  ·  Auto-submitted on timer expiry' : ''
    }`,
    margin,
    y
  );

  y += 8;

  // Student & Exam Info Grid
  const boxHeight = 29;
  doc.setFillColor(...COLORS.surface);
  doc.setDrawColor(...COLORS.border);
  doc.roundedRect(margin, y, contentWidth, boxHeight, 2.5, 2.5, 'FD');

  const colMid = margin + contentWidth / 2;
  doc.line(colMid, y + 4, colMid, y + boxHeight - 4);

  const infoRow = (label: string, value: string, x: number, rowY: number) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slate400);
    doc.text(label, x, rowY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.slate900);
    doc.text(value, x + 26, rowY);
  };

  infoRow('STUDENT NAME', result.studentName, margin + 5, y + 8);
  infoRow('STUDENT ID', result.studentId, margin + 5, y + 15.5);
  infoRow(
    'DEPARTMENT',
    studentMeta?.department
      ? studentMeta.department.length > 30
        ? 'AI & Data Science'
        : studentMeta.department
      : 'AI & Data Science',
    margin + 5,
    y + 23
  );

  infoRow('SUBMITTED', result.submittedAt, colMid + 5, y + 8);
  infoRow('TIME TAKEN', `${result.timeTakenMinutes} mins`, colMid + 5, y + 15.5);
  infoRow('YEAR', studentMeta?.year ?? 'II Year', colMid + 5, y + 23);

  y += boxHeight + 8;

  // KPI Score Summary Strip
  const statCount = 4;
  const statGap = 3;
  const statW = (contentWidth - statGap * (statCount - 1)) / statCount;
  const statH = 22;
  const stats = [
    {
      label: 'MARKS OBTAINED',
      value: `${result.marksObtained} / ${result.totalMarks}`,
      sub: `Pass mark: ${result.passMarks}`,
      color: COLORS.navy,
    },
    {
      label: 'PERCENTAGE',
      value: `${result.percentage}%`,
      sub: passed ? 'Above threshold' : 'Below threshold',
      color: passed ? COLORS.royal : COLORS.redText,
    },
    {
      label: 'CORRECT / WRONG',
      value: `${result.correctCount} / ${result.incorrectCount}`,
      sub: `of ${result.totalQuestions} questions`,
      color: COLORS.greenText,
    },
    {
      label: 'UNANSWERED',
      value: `${result.unansweredCount}`,
      sub: 'No negative marks',
      color: COLORS.slate600,
    },
  ];

  stats.forEach((stat, idx) => {
    const sx = margin + idx * (statW + statGap);
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(sx, y, statW, statH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...COLORS.slate400);
    doc.text(stat.label, sx + 4, y + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...stat.color);
    doc.text(stat.value, sx + 4, y + 13.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...COLORS.slate600);
    doc.text(stat.sub, sx + 4, y + 18.5);
  });

  y += statH + 7;

  // Score Progress Bar
  doc.setFillColor(...COLORS.border);
  doc.roundedRect(margin, y, contentWidth, 3.2, 1.5, 1.5, 'F');
  doc.setFillColor(...(passed ? COLORS.royal : COLORS.redText));
  const fillW = Math.max(2, (Math.min(100, result.percentage) / 100) * contentWidth);
  doc.roundedRect(margin, y, fillW, 3.2, 1.5, 1.5, 'F');

  y += 10;

  // Topic-wise Summary Table
  const topicMap = new Map<
    string,
    { total: number; correct: number; earned: number; maxMarks: number }
  >();
  result.answers.forEach((ans) => {
    const current = topicMap.get(ans.topic) ?? {
      total: 0,
      correct: 0,
      earned: 0,
      maxMarks: 0,
    };
    current.total += 1;
    current.maxMarks += ans.maxMarks;
    current.earned += ans.marksAwarded;
    if (ans.selectedIndex !== null && ans.selectedIndex === ans.correctIndex) {
      current.correct += 1;
    }
    topicMap.set(ans.topic, current);
  });

  if (topicMap.size > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.navy);
    doc.text('Topic-wise Performance Summary', margin, y);
    y += 4;

    doc.setFillColor(...COLORS.skySoft);
    doc.rect(margin, y, contentWidth, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.navy);
    doc.text('TOPIC', margin + 3, y + 4.8);
    doc.text('QUESTIONS', margin + 88, y + 4.8, { align: 'right' });
    doc.text('CORRECT', margin + 114, y + 4.8, { align: 'right' });
    doc.text('MARKS', margin + 144, y + 4.8, { align: 'right' });
    doc.text('ACCURACY', pageWidth - margin - 3, y + 4.8, { align: 'right' });
    y += 7;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    Array.from(topicMap.entries()).forEach(([topic, data], i) => {
      const accuracy =
        data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0;
      if (i % 2 === 1) {
        doc.setFillColor(...COLORS.surface);
        doc.rect(margin, y, contentWidth, 6.8, 'F');
      }
      doc.setTextColor(...COLORS.slate900);
      doc.text(topic, margin + 3, y + 4.7);
      doc.setTextColor(...COLORS.slate600);
      doc.text(String(data.total), margin + 88, y + 4.7, { align: 'right' });
      doc.text(String(data.correct), margin + 114, y + 4.7, { align: 'right' });
      doc.text(`${data.earned}/${data.maxMarks}`, margin + 144, y + 4.7, {
        align: 'right',
      });
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...(accuracy >= 50 ? COLORS.greenText : COLORS.redText));
      doc.text(`${accuracy}%`, pageWidth - margin - 3, y + 4.7, {
        align: 'right',
      });
      doc.setFont('helvetica', 'normal');
      y += 6.8;
    });

    doc.setDrawColor(...COLORS.border);
    doc.line(margin, y, pageWidth - margin, y);
    y += 9;
  }

  // Detailed Answer Review
  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...COLORS.navy);
  doc.text('Detailed Answer Review', margin, y);
  y += 5;

  result.answers.forEach((item, idx) => {
    const qLines = doc.splitTextToSize(
      `Q${idx + 1}. ${item.questionText}`,
      contentWidth - 30
    );
    const cardHeight = 14 + qLines.length * 4.2;
    ensureSpace(cardHeight + 3);

    const isCorrect =
      item.selectedIndex !== null && item.selectedIndex === item.correctIndex;
    const isSkipped = item.selectedIndex === null;

    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(margin, y, contentWidth, cardHeight, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);
    doc.setTextColor(...COLORS.slate900);
    doc.text(qLines, margin + 3.5, y + 5.2);

    const statusLabel = isCorrect
      ? 'Correct'
      : isSkipped
      ? 'Skipped'
      : 'Incorrect';
    doc.setFontSize(7.5);
    doc.setTextColor(
      ...(isCorrect
        ? COLORS.greenText
        : isSkipped
        ? COLORS.slate600
        : COLORS.redText)
    );
    doc.text(
      `${statusLabel} (${item.marksAwarded}/${item.maxMarks})`,
      pageWidth - margin - 3.5,
      y + 5.2,
      { align: 'right' }
    );

    const bottomY = y + 6.5 + qLines.length * 4.2;
    const yourText =
      item.selectedIndex !== null
        ? `${OPTION_LETTERS[item.selectedIndex]}. ${item.options[item.selectedIndex]}`
        : 'Not answered';
    const correctText = `${OPTION_LETTERS[item.correctIndex]}. ${
      item.options[item.correctIndex]
    }`;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...COLORS.slate600);
    const trimmedYour =
      yourText.length > 48 ? `${yourText.slice(0, 45)}...` : yourText;
    const trimmedCorrect =
      correctText.length > 48 ? `${correctText.slice(0, 45)}...` : correctText;

    doc.text(`Your Answer: ${trimmedYour}`, margin + 3.5, bottomY);
    doc.setTextColor(...COLORS.greenText);
    doc.text(`Correct: ${trimmedCorrect}`, margin + contentWidth / 2 + 2, bottomY);

    y += cardHeight + 2.8;
  });

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...COLORS.border);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slate400);
    doc.text(
      'Online Examination System  ·  Database Systems  ·  Demo Report',
      margin,
      pageHeight - 7
    );
    doc.text(
      `Page ${p} of ${totalPages}`,
      pageWidth - margin,
      pageHeight - 7,
      { align: 'right' }
    );
  }

  const safeCode = result.examCode.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeStudent = result.studentId.replace(/[^a-zA-Z0-9_-]/g, '');
  doc.save(`OES_Result_${safeCode}_${safeStudent}.pdf`);
}
