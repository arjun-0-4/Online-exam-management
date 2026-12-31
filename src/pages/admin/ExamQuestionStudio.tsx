import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Eye,
  FileEdit,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  DifficultyOption,
  ExamRecord,
  PRESET_MARKS,
  QUESTION_TYPES,
  QuestionDifficulty,
  QuestionRecord,
  QuestionReviewStatus,
  QuestionType,
  SubjectSyllabusRecord,
  TopicRecord,
} from '../../types/exam';
import {
  GenerateQuestionsRequest,
  QuestionTypeAllocation,
  generateQuestionDrafts,
  regenerateSingleDraft,
} from '../../services/aiQuestionService';
import { generateId } from '../../services/examService';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { StatusBadge } from '../../components/common/StatusBadge';

interface ExamQuestionStudioProps {
  exam: ExamRecord;
  exams?: ExamRecord[];
  questions: QuestionRecord[];
  syllabi?: SubjectSyllabusRecord[];
  topics?: TopicRecord[];
  onBack: () => void;
  onUpdateExam: (exam: ExamRecord) => void;
  onAddQuestion: (q: QuestionRecord) => void;
  onAddManyQuestions: (qs: QuestionRecord[]) => void;
  onUpdateQuestion: (q: QuestionRecord) => void;
  onDeleteQuestion: (id: string) => void;
  onReorderExamQuestions: (examId: string, orderedIds: string[]) => void;
  onApproveAllDrafts: (examId: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const STATUS_BADGE_MAP: Record<QuestionReviewStatus, string> = {
  Draft: 'bg-slate-100 text-slate-700',
  'Pending Review': 'bg-amber-100 text-amber-800',
  Approved: 'bg-emerald-50 text-emerald-700',
};

export function ExamQuestionStudio({
  exam,
  exams = [],
  questions,
  syllabi = [],
  topics = [],
  onBack,
  onUpdateExam,
  onAddQuestion,
  onAddManyQuestions,
  onUpdateQuestion,
  onDeleteQuestion,
  onReorderExamQuestions,
  onApproveAllDrafts,
  onNotify,
}: ExamQuestionStudioProps) {
  const [activeTab, setActiveTab] = useState<
    'paper' | 'ai' | 'bank' | 'manual'
  >(questions.filter((q) => q.examId === exam.id).length === 0 ? 'ai' : 'paper');

  // Paper tab filters & selection
  const [statusFilter, setStatusFilter] = useState<
    'All' | QuestionReviewStatus
  >('All');
  const [selectedPaperIds, setSelectedPaperIds] = useState<string[]>([]);

  // AI Generator state
  const matchingSyllabus =
    syllabi.find(
      (s) => s.name.toLowerCase() === exam.subject.toLowerCase()
    ) ?? syllabi[0];

  const [aiSubject, setAiSubject] = useState(exam.subject);
  const [aiSyllabusId, setAiSyllabusId] = useState(matchingSyllabus?.id ?? '');
  const [aiSyllabusText, setAiSyllabusText] = useState(
    exam.syllabusText ||
      matchingSyllabus?.syllabusText ||
      exam.description ||
      ''
  );

  const unitOptions = useMemo(() => {
    const sylTopics = topics.filter((t) =>
      aiSyllabusId ? t.syllabusId === aiSyllabusId : t.subject === aiSubject
    );
    const fromManaged = Array.from(new Set(sylTopics.map((t) => t.unit)));
    const fromExam =
      exam.syllabusTopics?.map((t) => `${t.unit}`) ?? [];
    const merged = Array.from(new Set([...fromExam, ...fromManaged]));
    return merged.length > 0
      ? merged
      : ['Unit I', 'Unit II', 'Unit III', 'Unit IV', 'Unit V'];
  }, [topics, aiSyllabusId, aiSubject, exam.syllabusTopics]);

  const topicOptions = useMemo(() => {
    return topics.filter((t) =>
      aiSyllabusId
        ? t.syllabusId === aiSyllabusId
        : t.subject.toLowerCase() === aiSubject.toLowerCase()
    );
  }, [topics, aiSyllabusId, aiSubject]);

  const [selectedUnits, setSelectedUnits] = useState<string[]>([
    unitOptions[0] ?? 'Unit I',
  ]);
  const [aiTopic, setAiTopic] = useState<string>('All');
  const [aiDifficulty, setAiDifficulty] = useState<DifficultyOption>('Mixed');
  const [typeAllocation, setTypeAllocation] = useState<QuestionTypeAllocation>(
    {
      MCQ: { count: 4, marksEach: 1 },
      'True/False': { count: 2, marksEach: 2 },
      'Fill in the Blanks': { count: 2, marksEach: 2 },
      'Short Answer': { count: 1, marksEach: 3 },
      Descriptive: { count: 1, marksEach: 5 },
      'Long Answer': { count: 0, marksEach: 10 },
    }
  );
  const [aiInstructions, setAiInstructions] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const [generatedDrafts, setGeneratedDrafts] = useState<QuestionRecord[]>([]);
  const [selectedDraftIds, setSelectedDraftIds] = useState<string[]>([]);
  const [regenCounter, setRegenCounter] = useState(1);

  // Question Bank picker tab state
  const [bankSearch, setBankSearch] = useState('');
  const [bankSubject, setBankSubject] = useState('All');
  const [bankTopic, setBankTopic] = useState('All');
  const [bankDifficulty, setBankDifficulty] = useState('All');
  const [bankType, setBankType] = useState('All');

  // Manual creation / edit form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mType, setMType] = useState<QuestionType>('MCQ');
  const [mText, setMText] = useState('');
  const [mOptions, setMOptions] = useState<[string, string, string, string]>([
    '',
    '',
    '',
    '',
  ]);
  const [mCorrectIndex, setMCorrectIndex] = useState<0 | 1 | 2 | 3>(0);
  const [mExplanation, setMExplanation] = useState('');
  const [mModelAnswer, setMModelAnswer] = useState('');
  const [mAcceptedAnswers, setMAcceptedAnswers] = useState('');
  const [mEvaluationPoints, setMEvaluationPoints] = useState('');
  const [mMarkingScheme, setMMarkingScheme] = useState('');
  const [mMarks, setMMarks] = useState<number>(2);
  const [mCustomMarks, setMCustomMarks] = useState('');
  const [mDifficulty, setMDifficulty] = useState<QuestionDifficulty>('Medium');
  const [mUnit, setMUnit] = useState(unitOptions[0] ?? 'Unit I');
  const [mTopic, setMTopic] = useState('');
  const [mError, setMError] = useState('');

  // Modals
  const [previewOpen, setPreviewOpen] = useState(false);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<QuestionRecord | null>(null);

  const examQuestions = useMemo(() => {
    return questions
      .filter((q) => q.examId === exam.id)
      .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
  }, [questions, exam.id]);

  const filteredQuestions = useMemo(() => {
    if (statusFilter === 'All') return examQuestions;
    return examQuestions.filter(
      (q) => (q.reviewStatus ?? 'Approved') === statusFilter
    );
  }, [examQuestions, statusFilter]);

  const stats = useMemo(() => {
    let totalMarks = 0;
    let approvedMarks = 0;
    let pendingMarks = 0;
    let approvedCount = 0;
    let pendingCount = 0;
    let draftCount = 0;
    for (const q of examQuestions) {
      totalMarks += q.marks;
      const st = q.reviewStatus ?? 'Approved';
      if (st === 'Approved') {
        approvedMarks += q.marks;
        approvedCount += 1;
      } else if (st === 'Pending Review') {
        pendingMarks += q.marks;
        pendingCount += 1;
      } else {
        draftCount += 1;
      }
    }
    const diff = totalMarks - exam.totalMarks;
    const unapprovedCount = pendingCount + draftCount;
    const marksMatch =
      approvedMarks === exam.totalMarks &&
      unapprovedCount === 0 &&
      examQuestions.length > 0;
    const canPublish = marksMatch;
    return {
      totalMarks,
      approvedMarks,
      pendingMarks,
      approvedCount,
      pendingCount,
      draftCount,
      unapprovedCount,
      diff,
      marksMatch,
      canPublish,
    };
  }, [examQuestions, exam.totalMarks]);

  const allocationSummary = useMemo(() => {
    let totalQuestions = 0;
    let totalMarks = 0;
    const rows = QUESTION_TYPES.map((qType) => {
      const entry = typeAllocation[qType];
      const count = Math.max(0, Math.floor(Number(entry.count) || 0));
      const marksEach = Math.max(0, Math.round(Number(entry.marksEach) || 0));
      const subtotal = count * marksEach;
      totalQuestions += count;
      totalMarks += subtotal;
      return { type: qType, count, marksEach, subtotal };
    });
    return { rows, totalQuestions, totalMarks };
  }, [typeAllocation]);

  const generatedDraftsTotalMarks = useMemo(
    () => generatedDrafts.reduce((sum, d) => sum + (Number(d.marks) || 0), 0),
    [generatedDrafts]
  );

  const updateTypeAllocation = (
    qType: QuestionType,
    field: 'count' | 'marksEach',
    value: number
  ) => {
    setTypeAllocation((prev) => ({
      ...prev,
      [qType]: {
        ...prev[qType],
        [field]:
          field === 'count'
            ? Math.max(0, Math.min(100, Math.floor(value || 0)))
            : Math.max(0, Math.min(100, Math.round(value || 0))),
      },
    }));
  };

  const applySampleBlueprint = () => {
    setTypeAllocation({
      MCQ: { count: 10, marksEach: 1 },
      'True/False': { count: 5, marksEach: 2 },
      'Fill in the Blanks': { count: 5, marksEach: 2 },
      'Short Answer': { count: 5, marksEach: 3 },
      Descriptive: { count: 3, marksEach: 5 },
      'Long Answer': { count: 2, marksEach: 10 },
    });
    setAiError('');
  };

  const clearTypeAllocation = () => {
    setTypeAllocation({
      MCQ: { count: 0, marksEach: 1 },
      'True/False': { count: 0, marksEach: 2 },
      'Fill in the Blanks': { count: 0, marksEach: 2 },
      'Short Answer': { count: 0, marksEach: 3 },
      Descriptive: { count: 0, marksEach: 5 },
      'Long Answer': { count: 0, marksEach: 10 },
    });
  };

  // Bank picker pool: approved questions NOT already in this exam
  const bankPool = useMemo(() => {
    const existingTexts = new Set(
      examQuestions.map((q) => q.text.trim().toLowerCase())
    );
    const qLower = bankSearch.trim().toLowerCase();
    return questions.filter((q) => {
      if (q.examId === exam.id) return false;
      if ((q.reviewStatus ?? 'Approved') !== 'Approved') return false;
      if (existingTexts.has(q.text.trim().toLowerCase())) return false;
      const srcExam = exams.find((e) => e.id === q.examId);
      const subjMatch =
        bankSubject === 'All' || srcExam?.subject === bankSubject;
      const topicMatch = bankTopic === 'All' || q.topic === bankTopic;
      const diffMatch =
        bankDifficulty === 'All' || q.difficulty === bankDifficulty;
      const typeMatch = bankType === 'All' || (q.type ?? 'MCQ') === bankType;
      const searchMatch =
        !qLower ||
        q.text.toLowerCase().includes(qLower) ||
        q.topic.toLowerCase().includes(qLower);
      return subjMatch && topicMatch && diffMatch && typeMatch && searchMatch;
    });
  }, [
    questions,
    examQuestions,
    exam.id,
    exams,
    bankSubject,
    bankTopic,
    bankDifficulty,
    bankType,
    bankSearch,
  ]);

  const bankSubjects = useMemo(
    () => ['All', ...Array.from(new Set(exams.map((e) => e.subject)))],
    [exams]
  );
  const bankTopics = useMemo(
    () => ['All', ...Array.from(new Set(questions.map((q) => q.topic))).sort()],
    [questions]
  );

  const toggleUnit = (unit: string) => {
    setSelectedUnits((prev) =>
      prev.includes(unit)
        ? prev.length > 1
          ? prev.filter((u) => u !== unit)
          : prev
        : [...prev, unit]
    );
  };

  const resolveMarks = (preset: number, custom: string): number => {
    const parsed = Number(custom);
    if (custom.trim() !== '' && Number.isFinite(parsed) && parsed > 0) {
      return Math.round(parsed);
    }
    return preset;
  };

  const handleSyllabusSelect = (id: string) => {
    setAiSyllabusId(id);
    const syl = syllabi.find((s) => s.id === id);
    if (syl) {
      setAiSubject(syl.name);
      setAiSyllabusText(syl.syllabusText);
      const units = Array.from(
        new Set(topics.filter((t) => t.syllabusId === id).map((t) => t.unit))
      );
      setSelectedUnits(units.length > 0 ? [units[0]] : ['Unit I']);
      setAiTopic('All');
    }
  };

  const buildCurrentRequest = (): GenerateQuestionsRequest => ({
    examId: exam.id,
    subject: aiSubject.trim() || exam.subject,
    syllabusText: aiSyllabusText,
    selectedUnits,
    selectedTopic: aiTopic !== 'All' ? aiTopic : undefined,
    difficulty: aiDifficulty,
    typeAllocation,
    customInstructions: aiInstructions.trim() || undefined,
    count: allocationSummary.totalQuestions,
  });

  const handleGenerate = async () => {
    if (!aiSubject.trim()) {
      setAiError('Subject name is required.');
      return;
    }
    if (!aiSyllabusText.trim() && selectedUnits.length === 0 && aiTopic === 'All') {
      setAiError('Provide syllabus content, select a unit, or choose a topic.');
      return;
    }
    if (allocationSummary.totalQuestions < 1) {
      setAiError(
        'Enter at least 1 question in the Question-Type-Wise Marks table.'
      );
      return;
    }
    if (allocationSummary.totalQuestions > 100) {
      setAiError('Demo Mode supports generating up to 100 questions per batch.');
      return;
    }
    const invalidRow = allocationSummary.rows.find(
      (r) => r.count > 0 && r.marksEach < 1
    );
    if (invalidRow) {
      setAiError(
        `Set Marks Each to at least 1 for "${invalidRow.type}" (currently ${invalidRow.marksEach}).`
      );
      return;
    }

    setAiError('');
    setAiGenerating(true);
    try {
      const drafts = await generateQuestionDrafts(buildCurrentRequest());
      setGeneratedDrafts(drafts);
      setSelectedDraftIds(drafts.map((d) => d.id));
      const sumMarks = drafts.reduce((s, d) => s + d.marks, 0);
      onNotify(
        `Generated exactly ${drafts.length} draft question(s) totaling ${sumMarks} marks.`,
        'info'
      );
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Could not generate question drafts.'
      );
    } finally {
      setAiGenerating(false);
    }
  };

  const handleUpdateDraft = (id: string, patch: Partial<QuestionRecord>) => {
    setGeneratedDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...patch } : d))
    );
  };

  const handleRegenerateDraft = (draft: QuestionRecord) => {
    const nextOffset = regenCounter + 1;
    setRegenCounter(nextOffset);
    const updated = regenerateSingleDraft({
      request: buildCurrentRequest(),
      current: draft,
      seedOffset: nextOffset,
    });
    setGeneratedDrafts((prev) =>
      prev.map((d) => (d.id === draft.id ? updated : d))
    );
    onNotify('Regenerated draft question.', 'info');
  };

  const commitDrafts = (
    draftsToSave: QuestionRecord[],
    status: QuestionReviewStatus
  ) => {
    if (draftsToSave.length === 0) return;
    const stamped = draftsToSave.map((d, idx) => ({
      ...d,
      reviewStatus: status,
      source: 'AI' as const,
      order: examQuestions.length + idx + 1,
    }));
    onAddManyQuestions(stamped);
    const removedIds = new Set(draftsToSave.map((d) => d.id));
    setGeneratedDrafts((prev) => prev.filter((d) => !removedIds.has(d.id)));
    setSelectedDraftIds((prev) => prev.filter((id) => !removedIds.has(id)));
    onNotify(
      `Saved ${stamped.length} question(s) as "${status}".`,
      status === 'Approved' ? 'success' : 'info'
    );
    if (generatedDrafts.length === draftsToSave.length) {
      setActiveTab('paper');
    }
  };

  const handleApproveSelectedPaper = () => {
    if (selectedPaperIds.length === 0) return;
    let count = 0;
    selectedPaperIds.forEach((id) => {
      const target = examQuestions.find((q) => q.id === id);
      if (target && (target.reviewStatus ?? 'Approved') !== 'Approved') {
        onUpdateQuestion({ ...target, reviewStatus: 'Approved' });
        count += 1;
      }
    });
    setSelectedPaperIds([]);
    if (count > 0) onNotify(`Approved ${count} selected question(s).`);
  };

  const handleCopyFromBank = (q: QuestionRecord) => {
    const copy: QuestionRecord = {
      ...q,
      id: generateId('QB'),
      examId: exam.id,
      reviewStatus: 'Approved',
      order: examQuestions.length + 1,
    };
    onAddQuestion(copy);
  };

  const resetManualForm = () => {
    setEditingId(null);
    setMType('MCQ');
    setMText('');
    setMOptions(['', '', '', '']);
    setMCorrectIndex(0);
    setMExplanation('');
    setMModelAnswer('');
    setMAcceptedAnswers('');
    setMEvaluationPoints('');
    setMMarkingScheme('');
    setMMarks(2);
    setMCustomMarks('');
    setMDifficulty('Medium');
    setMUnit(unitOptions[0] ?? 'Unit I');
    setMTopic('');
    setMError('');
  };

  const handleStartEditQuestion = (q: QuestionRecord) => {
    setEditingId(q.id);
    setMType(q.type ?? 'MCQ');
    setMText(q.text);
    setMOptions([...q.options] as [string, string, string, string]);
    setMCorrectIndex(q.correctIndex);
    setMExplanation(q.explanation ?? '');
    setMModelAnswer(q.modelAnswer ?? '');
    setMAcceptedAnswers((q.acceptedAnswers ?? []).join(', '));
    setMEvaluationPoints((q.evaluationPoints ?? []).join('\n'));
    setMMarkingScheme(q.markingScheme ?? '');
    if ((PRESET_MARKS as readonly number[]).includes(q.marks)) {
      setMMarks(q.marks);
      setMCustomMarks('');
    } else {
      setMMarks(2);
      setMCustomMarks(String(q.marks));
    }
    setMDifficulty(q.difficulty);
    setMUnit(q.unit ?? unitOptions[0] ?? 'Unit I');
    setMTopic(q.topic);
    setMError('');
    setActiveTab('manual');
  };

  const handleSaveManual = (reviewStatus: QuestionReviewStatus) => {
    if (!mText.trim()) {
      setMError('Question text is required.');
      return;
    }
    const finalMarks = resolveMarks(mMarks, mCustomMarks);
    if (finalMarks < 1) {
      setMError('Marks must be at least 1.');
      return;
    }
    if (mType === 'MCQ' && mOptions.some((o) => !o.trim())) {
      setMError('All four MCQ options (A–D) are required.');
      return;
    }
    if (
      (mType === 'Fill in the Blanks' ||
        mType === 'Short Answer' ||
        mType === 'Descriptive' ||
        mType === 'Long Answer') &&
      !mModelAnswer.trim()
    ) {
      setMError('Please provide the expected answer / model answer.');
      return;
    }

    const finalOptions: [string, string, string, string] =
      mType === 'MCQ'
        ? [
            mOptions[0].trim(),
            mOptions[1].trim(),
            mOptions[2].trim(),
            mOptions[3].trim(),
          ]
        : mType === 'True/False'
        ? ['True', 'False', 'N/A', 'N/A']
        : ['', '', '', ''];

    const existing = editingId
      ? examQuestions.find((q) => q.id === editingId)
      : undefined;

    const acceptedList = mAcceptedAnswers
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const evalPointsList = mEvaluationPoints
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: QuestionRecord = {
      id: editingId ?? generateId('QM'),
      examId: exam.id,
      type: mType,
      text: mText.trim(),
      options: finalOptions,
      correctIndex: mType === 'MCQ' || mType === 'True/False' ? mCorrectIndex : 0,
      modelAnswer:
        mType === 'MCQ'
          ? finalOptions[mCorrectIndex]
          : mType === 'True/False'
          ? mCorrectIndex === 0
            ? 'True'
            : 'False'
          : mModelAnswer.trim(),
      explanation: mExplanation.trim() || undefined,
      acceptedAnswers:
        mType === 'Fill in the Blanks' && acceptedList.length > 0
          ? acceptedList
          : undefined,
      evaluationPoints:
        (mType === 'Short Answer' ||
          mType === 'Descriptive' ||
          mType === 'Long Answer') &&
        evalPointsList.length > 0
          ? evalPointsList
          : undefined,
      markingScheme:
        mType === 'Long Answer' && mMarkingScheme.trim()
          ? mMarkingScheme.trim()
          : undefined,
      marks: finalMarks,
      topic: mTopic.trim() || mUnit || 'General',
      unit: mUnit,
      difficulty: mDifficulty,
      reviewStatus,
      source: existing?.source ?? 'Manual',
      order: existing?.order ?? examQuestions.length + 1,
    };

    if (editingId) {
      onUpdateQuestion(payload);
    } else {
      onAddQuestion(payload);
    }
    resetManualForm();
    setActiveTab('paper');
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= examQuestions.length) return;
    const ids = examQuestions.map((q) => q.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    onReorderExamQuestions(exam.id, ids);
  };

  const handlePublish = () => {
    onUpdateExam({
      ...exam,
      syllabusText: aiSyllabusText,
      status: 'Active',
    });
    setPublishConfirmOpen(false);
    onNotify(`Published "${exam.title}" — now live for students!`);
  };

  const renderMarksSelector = (
    selectedPreset: number,
    customValue: string,
    onPreset: (val: number) => void,
    onCustom: (val: string) => void,
    labelPrefix: string
  ) => (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {PRESET_MARKS.map((m) => {
          const active = customValue.trim() === '' && selectedPreset === m;
          return (
            <button
              key={`${labelPrefix}-${m}`}
              type="button"
              onClick={() => {
                onPreset(m);
                onCustom('');
              }}
              className={`min-w-[38px] px-2.5 py-1.5 text-xs font-mono font-semibold rounded-md border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white'
                  : 'bg-[#F8FAFD] border-[#E2E8F2] text-slate-700 hover:border-[#2563EB]'
              }`}
            >
              {m}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-slate-500">Custom marks:</span>
        <input
          type="number"
          min={1}
          max={100}
          value={customValue}
          onChange={(e) => onCustom(e.target.value)}
          placeholder="e.g. 8"
          className="w-24 px-2.5 py-1 text-xs font-mono border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#2563EB]"
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-200 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Exam Management</span>
            </button>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold font-display text-white">
                {exam.title}
              </h2>
              <StatusBadge status={exam.status} />
            </div>
            <p className="text-xs sm:text-sm text-sky-100/80">
              {exam.code} · {exam.subject} · {exam.durationMinutes} mins ·
              Target: {exam.totalMarks} marks
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              disabled={examQuestions.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-white/10 hover:bg-white/20 disabled:opacity-40 border border-white/20 rounded-lg cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Preview Paper</span>
            </button>

            <button
              type="button"
              disabled={!stats.canPublish}
              onClick={() => setPublishConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-600 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              <Rocket className="w-4 h-4" />
              <span>
                {exam.status === 'Active' ? 'Republish Exam' : 'Publish Exam'}
              </span>
            </button>
          </div>
        </div>

        {/* Marks & Review Validation Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10">
          <div className="bg-white/10 rounded-lg px-3.5 py-2.5">
            <p className="text-[11px] text-sky-200">Total Questions</p>
            <p className="text-lg font-bold font-mono text-white tabular-nums">
              {examQuestions.length}
            </p>
          </div>
          <div className="bg-white/10 rounded-lg px-3.5 py-2.5">
            <p className="text-[11px] text-sky-200">Current / Target Marks</p>
            <p
              className={`text-lg font-bold font-mono tabular-nums ${
                stats.totalMarks === exam.totalMarks
                  ? 'text-emerald-300'
                  : 'text-amber-300'
              }`}
            >
              {stats.totalMarks} / {exam.totalMarks}
            </p>
          </div>
          <div className="bg-white/10 rounded-lg px-3.5 py-2.5">
            <p className="text-[11px] text-sky-200">Approved</p>
            <p className="text-lg font-bold font-mono text-emerald-300 tabular-nums">
              {stats.approvedCount}{' '}
              <span className="text-xs font-normal text-sky-200">
                ({stats.approvedMarks}m)
              </span>
            </p>
          </div>
          <div className="bg-white/10 rounded-lg px-3.5 py-2.5">
            <p className="text-[11px] text-sky-200">Draft / Pending Review</p>
            <p className="text-lg font-bold font-mono text-amber-300 tabular-nums">
              {stats.draftCount} / {stats.pendingCount}
            </p>
          </div>
        </div>
      </div>

      {/* Validation Banner */}
      {!stats.canPublish ? (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs sm:text-sm ${
            stats.diff > 0
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {examQuestions.length === 0
                ? `Add approved questions totaling exactly ${exam.totalMarks} marks to publish this examination.`
                : stats.unapprovedCount > 0
                ? `${stats.unapprovedCount} question(s) are still Draft or Pending Review. Only Approved questions can be published.`
                : stats.diff < 0
                ? `Approved marks are short by ${Math.abs(stats.diff)} mark(s) (${stats.totalMarks}/${exam.totalMarks}).`
                : `Approved marks exceed target by ${stats.diff} mark(s) (${stats.totalMarks}/${exam.totalMarks}).`}
            </span>
          </span>
          {stats.unapprovedCount > 0 ? (
            <button
              type="button"
              onClick={() => onApproveAllDrafts(exam.id)}
              className="px-3 py-1.5 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#1A4070] cursor-pointer whitespace-nowrap"
            >
              Approve All ({stats.unapprovedCount})
            </button>
          ) : null}
        </div>
      ) : (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Ready to publish: {examQuestions.length} approved question(s)
            totaling exactly {exam.totalMarks} marks.
          </span>
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-[#E2E8F2] overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('paper')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'paper'
              ? 'border-[#1D4ED8] text-[#1D4ED8]'
              : 'border-transparent text-slate-600 hover:text-[#0B1F3A]'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Question Paper ({examQuestions.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ai')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'ai'
              ? 'border-[#1D4ED8] text-[#1D4ED8]'
              : 'border-transparent text-slate-600 hover:text-[#0B1F3A]'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>AI Generator &amp; Review</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('bank')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'bank'
              ? 'border-[#1D4ED8] text-[#1D4ED8]'
              : 'border-transparent text-slate-600 hover:text-[#0B1F3A]'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>From Question Bank ({bankPool.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (activeTab !== 'manual') resetManualForm();
            setActiveTab('manual');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'manual'
              ? 'border-[#1D4ED8] text-[#1D4ED8]'
              : 'border-transparent text-slate-600 hover:text-[#0B1F3A]'
          }`}
        >
          <Plus className="w-4 h-4" />
          <span>{editingId ? 'Edit Question' : 'Manual Question'}</span>
        </button>
      </div>

      {/* TAB 1: QUESTION PAPER */}
      {activeTab === 'paper' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5FA] rounded-lg border border-[#E2E8F2]">
              {(
                ['All', 'Draft', 'Pending Review', 'Approved'] as const
              ).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    statusFilter === tab
                      ? 'bg-white text-[#0B1F3A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedPaperIds.length > 0 ? (
                <button
                  type="button"
                  onClick={handleApproveSelectedPaper}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve Selected ({selectedPaperIds.length})</span>
                </button>
              ) : null}
              {stats.unapprovedCount > 0 ? (
                <button
                  type="button"
                  onClick={() => onApproveAllDrafts(exam.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0B1F3A] hover:bg-[#1A4070] text-white rounded-lg cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve All ({stats.unapprovedCount})</span>
                </button>
              ) : null}
            </div>
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#E2E8F2] p-12 text-center space-y-3">
              <p className="text-sm font-semibold text-[#0B1F3A]">
                No questions in this view
              </p>
              <p className="text-xs text-slate-500">
                Generate drafts with AI, pick approved questions from the bank,
                or create a question manually.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredQuestions.map((q) => {
                const realIdx = examQuestions.findIndex((i) => i.id === q.id);
                const qType = q.type ?? 'MCQ';
                const status = q.reviewStatus ?? 'Approved';
                const source = q.source ?? 'Manual';
                const checked = selectedPaperIds.includes(q.id);

                return (
                  <article
                    key={q.id}
                    className={`bg-white rounded-xl border p-5 space-y-3 ${
                      status !== 'Approved'
                        ? 'border-amber-200 bg-amber-50/10'
                        : 'border-[#E2E8F2]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedPaperIds((prev) =>
                              prev.includes(q.id)
                                ? prev.filter((id) => id !== q.id)
                                : [...prev, q.id]
                            )
                          }
                          aria-label={`Select question ${realIdx + 1}`}
                          className="mt-1 w-4 h-4 rounded text-[#1D4ED8] cursor-pointer shrink-0"
                        />
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono font-bold text-[#0B1F3A]">
                              Q{realIdx + 1}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#F1F5FA] text-[#0B1F3A] font-medium">
                              {qType}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#E8F1FC] text-[#1D4ED8] font-mono font-semibold tabular-nums">
                              {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                              {q.difficulty}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded font-medium ${
                                source === 'AI'
                                  ? 'bg-indigo-50 text-indigo-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {source === 'AI' ? 'AI Demo' : 'Manual'}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${STATUS_BADGE_MAP[status]}`}
                            >
                              {status === 'Approved' ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <FileEdit className="w-3 h-3" />
                              )}
                              {status}
                            </span>
                          </div>
                          <p className="text-sm sm:text-base font-medium text-[#0B1F3A] leading-relaxed">
                            {q.text}
                          </p>
                          <p className="text-xs text-slate-500">
                            {q.unit ? `${q.unit} · ` : ''}Topic: {q.topic}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {statusFilter === 'All' ? (
                          <>
                            <button
                              type="button"
                              disabled={realIdx === 0}
                              onClick={() => handleMove(realIdx, -1)}
                              aria-label="Move up"
                              className="p-1.5 rounded-md border border-[#E2E8F2] text-slate-500 hover:text-[#0B1F3A] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={realIdx === examQuestions.length - 1}
                              onClick={() => handleMove(realIdx, 1)}
                              aria-label="Move down"
                              className="p-1.5 rounded-md border border-[#E2E8F2] text-slate-500 hover:text-[#0B1F3A] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : null}

                        <select
                          aria-label="Question review status"
                          value={status}
                          onChange={(e) =>
                            onUpdateQuestion({
                              ...q,
                              reviewStatus: e.target
                                .value as QuestionReviewStatus,
                            })
                          }
                          className="px-2 py-1 text-xs font-medium border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#2563EB]"
                        >
                          <option value="Draft">Draft</option>
                          <option value="Pending Review">Pending Review</option>
                          <option value="Approved">Approved</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => handleStartEditQuestion(q)}
                          aria-label="Edit question"
                          className="p-1.5 text-slate-500 hover:text-[#1D4ED8] hover:bg-[#E8F1FC] rounded-md cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(q)}
                          aria-label="Delete question"
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {qType === 'MCQ' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pl-7">
                        {q.options.map((opt, oIdx) => (
                          <div
                            key={oIdx}
                            className={`px-3 py-2 rounded-lg border flex items-center gap-2 ${
                              oIdx === q.correctIndex
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-medium'
                                : 'bg-[#F8FAFD] border-[#E2E8F2] text-slate-600'
                            }`}
                          >
                            <span className="font-mono font-bold">
                              {OPTION_LETTERS[oIdx]}.
                            </span>
                            <span className="break-words">{opt}</span>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {(q.modelAnswer ||
                      q.explanation ||
                      (q.acceptedAnswers?.length ?? 0) > 0 ||
                      (q.evaluationPoints?.length ?? 0) > 0 ||
                      q.markingScheme) ? (
                      <div className="ml-7 bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg px-3.5 py-2.5 text-xs text-slate-700 space-y-1 leading-relaxed">
                        {q.modelAnswer && qType !== 'MCQ' ? (
                          <p>
                            <strong className="text-[#0B1F3A]">
                              Expected / Model Answer:
                            </strong>{' '}
                            {q.modelAnswer}
                          </p>
                        ) : null}
                        {q.acceptedAnswers && q.acceptedAnswers.length > 0 ? (
                          <p>
                            <strong className="text-[#0B1F3A]">
                              Accepted Alternatives:
                            </strong>{' '}
                            {q.acceptedAnswers.join(', ')}
                          </p>
                        ) : null}
                        {q.explanation ? (
                          <p>
                            <strong className="text-[#0B1F3A]">
                              Explanation:
                            </strong>{' '}
                            {q.explanation}
                          </p>
                        ) : null}
                        {q.evaluationPoints && q.evaluationPoints.length > 0 ? (
                          <p>
                            <strong className="text-[#0B1F3A]">
                              Evaluation Points:
                            </strong>{' '}
                            {q.evaluationPoints.join(' · ')}
                          </p>
                        ) : null}
                        {q.markingScheme ? (
                          <p>
                            <strong className="text-[#0B1F3A]">
                              Marking Scheme:
                            </strong>{' '}
                            {q.markingScheme}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: AI QUESTION GENERATOR & STAFF REVIEW */}
      {activeTab === 'ai' && (
        <div className="space-y-6">
          <div className="bg-[#E8F1FC] border border-[#C7DCF8] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#0B1F3A]">
            <span className="inline-flex items-start gap-2 font-medium">
              <Sparkles className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
              <span>
                <strong>Demo Mode (No Live AI API Connected):</strong> Generates
                the <strong>exact</strong> requested count of structured,
                syllabus-relevant draft questions locally. Generated questions
                start as <strong>Pending Review</strong> and are never published
                automatically.
              </span>
            </span>
            <span className="px-2.5 py-1 rounded bg-white border border-[#C7DCF8] font-semibold text-[#1D4ED8] whitespace-nowrap shrink-0">
              Flask AI Endpoint Ready
            </span>
          </div>

          <section className="bg-white rounded-xl border border-[#E2E8F2] p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                  Subject Name
                </label>
                <input
                  type="text"
                  value={aiSubject}
                  onChange={(e) => setAiSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                  Syllabus Source
                </label>
                <select
                  value={aiSyllabusId}
                  onChange={(e) => handleSyllabusSelect(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="">Custom / Exam Syllabus</option>
                  {syllabi.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                  Topic Focus
                </label>
                <select
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="All">All Syllabus Topics</option>
                  {topicOptions.map((t) => (
                    <option key={t.id} value={t.title}>
                      {t.unit} — {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                  Difficulty Level
                </label>
                <select
                  value={aiDifficulty}
                  onChange={(e) =>
                    setAiDifficulty(e.target.value as DifficultyOption)
                  }
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                  <option value="Mixed">Mixed (Easy / Medium / Hard)</option>
                </select>
              </div>
            </div>

            {/* Question-Type-Wise Marks Allocation Table */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold font-display text-[#0B1F3A]">
                    Question-Type-Wise Marks Allocation
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure independent question counts and marks per question
                    for each type. Set count to 0 to skip a type.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={applySampleBlueprint}
                    className="px-3 py-1.5 text-xs font-medium text-[#1D4ED8] bg-[#E8F1FC] hover:bg-[#D4E6FA] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    Load Sample (30 Q · 80m)
                  </button>
                  <button
                    type="button"
                    onClick={clearTypeAllocation}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-[#F1F5FA] hover:bg-[#E2E8F2] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div className="border border-[#E2E8F2] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[540px]">
                    <thead>
                      <tr className="bg-[#F8FAFD] border-b border-[#E2E8F2] text-xs font-semibold text-slate-600">
                        <th className="py-2.5 px-4">Question Type</th>
                        <th className="py-2.5 px-4 text-right w-40">
                          Number of Questions
                        </th>
                        <th className="py-2.5 px-4 text-right w-36">
                          Marks Each
                        </th>
                        <th className="py-2.5 px-4 text-right w-32">
                          Subtotal
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F7] text-sm">
                      {allocationSummary.rows.map((row) => {
                        const active = row.count > 0;
                        return (
                          <tr
                            key={row.type}
                            className={
                              active ? 'bg-white' : 'bg-[#F8FAFD]/60 opacity-75'
                            }
                          >
                            <td className="py-2.5 px-4">
                              <span
                                className={`font-medium ${
                                  active ? 'text-[#0B1F3A]' : 'text-slate-500'
                                }`}
                              >
                                {row.type === 'True/False'
                                  ? 'True or False'
                                  : row.type === 'Descriptive'
                                  ? 'Descriptive Answer'
                                  : row.type}
                              </span>
                            </td>
                            <td className="py-2 px-4 text-right">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                aria-label={`${row.type} question count`}
                                value={typeAllocation[row.type].count}
                                onChange={(e) =>
                                  updateTypeAllocation(
                                    row.type,
                                    'count',
                                    Number(e.target.value)
                                  )
                                }
                                className="w-24 px-2.5 py-1.5 text-sm font-mono text-right border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB] tabular-nums"
                              />
                            </td>
                            <td className="py-2 px-4 text-right">
                              <input
                                list="type-marks-presets"
                                type="number"
                                min={1}
                                max={100}
                                aria-label={`${row.type} marks per question`}
                                value={typeAllocation[row.type].marksEach}
                                onChange={(e) =>
                                  updateTypeAllocation(
                                    row.type,
                                    'marksEach',
                                    Number(e.target.value)
                                  )
                                }
                                className="w-24 px-2.5 py-1.5 text-sm font-mono text-right border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB] tabular-nums"
                              />
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                              {active ? (
                                <span className="font-semibold text-[#1D4ED8]">
                                  {row.count} × {row.marksEach} = {row.subtotal}
                                </span>
                              ) : (
                                <span className="text-slate-400">0</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-[#0B1F3A] text-white text-sm font-semibold">
                        <td className="py-3 px-4">Total Blueprint</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {allocationSummary.totalQuestions} questions
                        </td>
                        <td className="py-3 px-4 text-right text-xs text-sky-200 font-normal">
                          Auto-calculated
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-base text-sky-300 tabular-nums">
                          {allocationSummary.totalMarks} marks
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                <datalist id="type-marks-presets">
                  {PRESET_MARKS.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </div>

              {/* Exam Target Sync Helper */}
              {allocationSummary.totalMarks > 0 &&
              allocationSummary.totalMarks !== exam.totalMarks ? (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <span>
                    Blueprint total is{' '}
                    <strong className="font-mono">
                      {allocationSummary.totalMarks} marks
                    </strong>
                    , while this exam&apos;s configured maximum is{' '}
                    <strong className="font-mono">{exam.totalMarks} marks</strong>.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateExam({
                        ...exam,
                        totalMarks: allocationSummary.totalMarks,
                        passMarks: Math.ceil(allocationSummary.totalMarks * 0.5),
                      });
                      onNotify(
                        `Updated exam target to ${allocationSummary.totalMarks} marks.`
                      );
                    }}
                    className="px-2.5 py-1 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#1A4070] cursor-pointer whitespace-nowrap"
                  >
                    Set Exam Total to {allocationSummary.totalMarks}m
                  </button>
                </div>
              ) : allocationSummary.totalMarks === exam.totalMarks ? (
                <p className="text-xs text-emerald-700 font-medium inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Blueprint matches this exam&apos;s target ({exam.totalMarks}{' '}
                  marks).
                </p>
              ) : null}
            </div>

            <div>
              <p className="text-sm font-medium text-[#0B1F3A] mb-2">
                Select Units / Modules
              </p>
              <div className="flex flex-wrap gap-2">
                {unitOptions.map((u) => {
                  const selected = selectedUnits.includes(u);
                  return (
                    <button
                      key={u}
                      type="button"
                      onClick={() => toggleUnit(u)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                          : 'bg-[#F8FAFD] border-[#E2E8F2] text-slate-700 hover:border-[#2563EB]'
                      }`}
                    >
                      {u}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                  Syllabus Content
                </label>
                <textarea
                  rows={4}
                  value={aiSyllabusText}
                  onChange={(e) => setAiSyllabusText(e.target.value)}
                  placeholder="Paste key syllabus units, concepts, or terms..."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                  Optional Instructions for Generation
                </label>
                <textarea
                  rows={4}
                  value={aiInstructions}
                  onChange={(e) => setAiInstructions(e.target.value)}
                  placeholder="e.g. Emphasize practical SQL examples, avoid overly ambiguous wording, include rubric details..."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>

            {aiError ? (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {aiError}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EEF2F7]">
              <p className="text-xs text-slate-500">
                Will generate{' '}
                <strong>EXACTLY {allocationSummary.totalQuestions}</strong>{' '}
                question(s) totaling{' '}
                <strong>{allocationSummary.totalMarks} marks</strong> (
                {aiDifficulty} difficulty) for staff review.
              </p>
              <button
                type="button"
                disabled={aiGenerating || allocationSummary.totalQuestions < 1}
                onClick={handleGenerate}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F3A] hover:bg-[#1A4070] disabled:opacity-60 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                {aiGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      Generating {allocationSummary.totalQuestions} Questions...
                    </span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>
                      Generate {allocationSummary.totalQuestions} Questions (
                      {allocationSummary.totalMarks}m)
                    </span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Staff Review & Edit Generated Questions */}
          {generatedDrafts.length > 0 ? (
            <section className="space-y-4">
              <div className="bg-white rounded-xl border border-indigo-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
                    Review Generated Questions ({generatedDrafts.length} ·{' '}
                    <span className="font-mono text-[#1D4ED8] tabular-nums">
                      {generatedDraftsTotalMarks} marks
                    </span>
                    )
                  </h3>
                  <p className="text-xs text-slate-500">
                    Edit text, options, type, marks per question, or regenerate
                    individual items. Totals update automatically.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setGeneratedDrafts([])}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-[#E2E8F2] bg-white rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    Discard All
                  </button>
                  <button
                    type="button"
                    onClick={() => commitDrafts(generatedDrafts, 'Draft')}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    Save All as Draft
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      commitDrafts(generatedDrafts, 'Pending Review')
                    }
                    className="px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg cursor-pointer"
                  >
                    Send All for Review
                  </button>
                  <button
                    type="button"
                    disabled={selectedDraftIds.length === 0}
                    onClick={() =>
                      commitDrafts(
                        generatedDrafts.filter((d) =>
                          selectedDraftIds.includes(d.id)
                        ),
                        'Approved'
                      )
                    }
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 rounded-lg cursor-pointer"
                  >
                    Approve Selected ({selectedDraftIds.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => commitDrafts(generatedDrafts, 'Approved')}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
                  >
                    Approve All
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {generatedDrafts.map((draft, idx) => {
                  const dType = draft.type ?? 'MCQ';
                  const isSelected = selectedDraftIds.includes(draft.id);
                  return (
                    <div
                      key={draft.id}
                      className="bg-white rounded-xl border border-indigo-200 p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() =>
                              setSelectedDraftIds((prev) =>
                                prev.includes(draft.id)
                                  ? prev.filter((id) => id !== draft.id)
                                  : [...prev, draft.id]
                              )
                            }
                            aria-label={`Select draft ${idx + 1}`}
                            className="w-4 h-4 rounded text-[#1D4ED8] cursor-pointer"
                          />
                          <span className="font-mono font-bold text-indigo-700">
                            #{idx + 1}
                          </span>
                          <select
                            value={dType}
                            onChange={(e) =>
                              handleUpdateDraft(draft.id, {
                                type: e.target.value as QuestionType,
                              })
                            }
                            className="px-2 py-1 text-xs border border-[#CBD5E1] rounded bg-white"
                          >
                            {QUESTION_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                          <select
                            value={draft.difficulty}
                            onChange={(e) =>
                              handleUpdateDraft(draft.id, {
                                difficulty: e.target
                                  .value as QuestionDifficulty,
                              })
                            }
                            className="px-2 py-1 text-xs border border-[#CBD5E1] rounded bg-white"
                          >
                            <option value="Easy">Easy</option>
                            <option value="Medium">Medium</option>
                            <option value="Hard">Hard</option>
                          </select>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={draft.marks}
                            onChange={(e) =>
                              handleUpdateDraft(draft.id, {
                                marks: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            aria-label="Draft marks"
                            className="w-16 px-2 py-1 text-xs font-mono border border-[#CBD5E1] rounded"
                          />
                          <span className="text-slate-500">marks</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleRegenerateDraft(draft)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#1D4ED8] bg-[#E8F1FC] hover:bg-[#D4E6FA] rounded-md cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Regenerate</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => commitDrafts([draft], 'Approved')}
                            className="px-2.5 py-1 text-xs font-semibold bg-emerald-600 text-white rounded-md hover:bg-emerald-700 cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setGeneratedDrafts((prev) =>
                                prev.filter((d) => d.id !== draft.id)
                              );
                              setSelectedDraftIds((prev) =>
                                prev.filter((id) => id !== draft.id)
                              );
                            }}
                            aria-label="Delete draft"
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <textarea
                        rows={2}
                        value={draft.text}
                        onChange={(e) =>
                          handleUpdateDraft(draft.id, { text: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
                      />

                      {dType === 'MCQ' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {([0, 1, 2, 3] as const).map((oi) => (
                            <div key={oi} className="flex items-center gap-2">
                              <input
                                type="radio"
                                name={`draft-correct-${draft.id}`}
                                checked={draft.correctIndex === oi}
                                onChange={() =>
                                  handleUpdateDraft(draft.id, {
                                    correctIndex: oi,
                                    modelAnswer: draft.options[oi],
                                  })
                                }
                                className="w-3.5 h-3.5 text-emerald-600"
                              />
                              <input
                                type="text"
                                value={draft.options[oi]}
                                onChange={(e) => {
                                  const next = [...draft.options] as [
                                    string,
                                    string,
                                    string,
                                    string,
                                  ];
                                  next[oi] = e.target.value;
                                  handleUpdateDraft(draft.id, {
                                    options: next,
                                  });
                                }}
                                className="flex-1 px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-md"
                              />
                            </div>
                          ))}
                        </div>
                      ) : dType === 'True/False' ? (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-medium text-slate-600">
                            Correct:
                          </span>
                          {(['True', 'False'] as const).map((lbl, oi) => (
                            <button
                              key={lbl}
                              type="button"
                              onClick={() =>
                                handleUpdateDraft(draft.id, {
                                  correctIndex: oi as 0 | 1,
                                  modelAnswer: lbl,
                                })
                              }
                              className={`px-3 py-1 rounded-md border font-semibold cursor-pointer ${
                                draft.correctIndex === oi
                                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                                  : 'bg-white text-slate-700 border-[#CBD5E1]'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <textarea
                          rows={2}
                          value={draft.modelAnswer ?? ''}
                          onChange={(e) =>
                            handleUpdateDraft(draft.id, {
                              modelAnswer: e.target.value,
                            })
                          }
                          placeholder="Expected answer / model answer"
                          className="w-full px-3 py-1.5 text-xs border border-[#E2E8F2] bg-[#F8FAFD] rounded-lg"
                        />
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                        {dType === 'MCQ' || dType === 'True/False' ? (
                          <input
                            type="text"
                            value={draft.explanation ?? ''}
                            onChange={(e) =>
                              handleUpdateDraft(draft.id, {
                                explanation: e.target.value,
                              })
                            }
                            placeholder="Explanation for correct answer..."
                            className="md:col-span-2 px-3 py-1.5 border border-[#E2E8F2] bg-[#F8FAFD] rounded-md"
                          />
                        ) : null}

                        {dType === 'Fill in the Blanks' ? (
                          <input
                            type="text"
                            value={(draft.acceptedAnswers ?? []).join(', ')}
                            onChange={(e) =>
                              handleUpdateDraft(draft.id, {
                                acceptedAnswers: e.target.value
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean),
                              })
                            }
                            placeholder="Accepted alternative answers (comma-separated)"
                            className="md:col-span-2 px-3 py-1.5 border border-[#E2E8F2] bg-[#F8FAFD] rounded-md"
                          />
                        ) : null}

                        {dType === 'Long Answer' ? (
                          <input
                            type="text"
                            value={draft.markingScheme ?? ''}
                            onChange={(e) =>
                              handleUpdateDraft(draft.id, {
                                markingScheme: e.target.value,
                              })
                            }
                            placeholder="Marking scheme / rubric breakdown"
                            className="md:col-span-2 px-3 py-1.5 border border-[#E2E8F2] bg-[#F8FAFD] rounded-md"
                          />
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      )}

      {/* TAB 3: SELECT FROM APPROVED QUESTION BANK */}
      {activeTab === 'bank' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-[#E2E8F2] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={bankSearch}
                onChange={(e) => setBankSearch(e.target.value)}
                placeholder="Search bank..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg"
              />
            </div>
            <select
              value={bankSubject}
              onChange={(e) => setBankSubject(e.target.value)}
              className="px-3 py-2 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg"
            >
              {bankSubjects.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'All Subjects' : s}
                </option>
              ))}
            </select>
            <select
              value={bankTopic}
              onChange={(e) => setBankTopic(e.target.value)}
              className="px-3 py-2 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg"
            >
              {bankTopics.map((t) => (
                <option key={t} value={t}>
                  {t === 'All' ? 'All Topics' : t}
                </option>
              ))}
            </select>
            <select
              value={bankDifficulty}
              onChange={(e) => setBankDifficulty(e.target.value)}
              className="px-3 py-2 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg"
            >
              <option value="All">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <select
              value={bankType}
              onChange={(e) => setBankType(e.target.value)}
              className="px-3 py-2 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg"
            >
              <option value="All">All Question Types</option>
              {QUESTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {bankPool.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#E2E8F2] p-12 text-center text-sm text-slate-500">
              No additional approved bank questions match these filters.
            </div>
          ) : (
            <div className="space-y-3">
              {bankPool.map((q) => (
                <div
                  key={q.id}
                  className="bg-white rounded-xl border border-[#E2E8F2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded bg-[#F1F5FA] text-[#0B1F3A] font-medium">
                        {q.type ?? 'MCQ'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#E8F1FC] text-[#1D4ED8] font-mono font-semibold">
                        {q.marks}m
                      </span>
                      <span className="text-slate-500">
                        {q.topic} · {q.difficulty}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#0B1F3A]">
                      {q.text}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyFromBank(q)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add to Exam</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: DYNAMIC MANUAL QUESTION CREATION */}
      {activeTab === 'manual' && (
        <section className="bg-white rounded-xl border border-[#E2E8F2] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2F7] pb-3">
            <div>
              <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
                {editingId ? 'Edit Question' : 'Create Question Manually'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Form adapts dynamically to MCQ, True/False, Fill in the Blanks,
                Short Answer, Descriptive, or Long Answer
              </p>
            </div>
            {editingId ? (
              <button
                type="button"
                onClick={resetManualForm}
                className="text-xs font-medium text-slate-500 hover:text-[#0B1F3A] cursor-pointer"
              >
                Cancel Edit
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                Question Type
              </label>
              <select
                value={mType}
                onChange={(e) => setMType(e.target.value as QuestionType)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                {QUESTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                Difficulty
              </label>
              <select
                value={mDifficulty}
                onChange={(e) =>
                  setMDifficulty(e.target.value as QuestionDifficulty)
                }
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                Unit / Module
              </label>
              <select
                value={mUnit}
                onChange={(e) => setMUnit(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                {unitOptions.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                Topic
              </label>
              <input
                list="studio-manual-topics"
                type="text"
                value={mTopic}
                onChange={(e) => setMTopic(e.target.value)}
                placeholder="e.g. Normalization"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
              <datalist id="studio-manual-topics">
                {topics.map((t) => (
                  <option key={t.id} value={t.title} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-[#0B1F3A] mb-2">
              Marks (Preset or Custom)
            </p>
            {renderMarksSelector(
              mMarks,
              mCustomMarks,
              setMMarks,
              setMCustomMarks,
              'manual'
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
              Question Text
            </label>
            <textarea
              rows={3}
              value={mText}
              onChange={(e) => setMText(e.target.value)}
              placeholder={
                mType === 'Fill in the Blanks'
                  ? 'Use __________ for the blank space...'
                  : 'Enter your question prompt...'
              }
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg"
            />
          </div>

          {mType === 'MCQ' ? (
            <div className="space-y-3">
              <p className="text-sm font-medium text-[#0B1F3A]">
                Answer Options (select correct choice)
              </p>
              {([0, 1, 2, 3] as const).map((idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="manual-mcq-correct"
                    checked={mCorrectIndex === idx}
                    onChange={() => setMCorrectIndex(idx)}
                    className="w-4 h-4 text-emerald-600 cursor-pointer"
                  />
                  <span className="w-7 h-7 rounded bg-[#F1F5FA] border border-[#E2E8F2] text-xs font-mono font-bold flex items-center justify-center">
                    {OPTION_LETTERS[idx]}
                  </span>
                  <input
                    type="text"
                    value={mOptions[idx]}
                    onChange={(e) => {
                      const next = [...mOptions] as [
                        string,
                        string,
                        string,
                        string,
                      ];
                      next[idx] = e.target.value;
                      setMOptions(next);
                    }}
                    placeholder={`Option ${OPTION_LETTERS[idx]}`}
                    className="flex-1 px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
              ))}
              <textarea
                rows={2}
                value={mExplanation}
                onChange={(e) => setMExplanation(e.target.value)}
                placeholder="Explanation for why this option is correct (optional)..."
                className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
          ) : mType === 'True/False' ? (
            <div className="space-y-3">
              <div className="flex gap-3">
                {(['True', 'False'] as const).map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setMCorrectIndex(idx as 0 | 1)}
                    className={`px-5 py-2 text-sm font-semibold rounded-lg border cursor-pointer ${
                      mCorrectIndex === idx
                        ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white'
                        : 'bg-white border-[#E2E8F2] text-slate-700'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={mExplanation}
                onChange={(e) => setMExplanation(e.target.value)}
                placeholder="Explanation (optional)..."
                className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
          ) : mType === 'Fill in the Blanks' ? (
            <div className="space-y-3">
              <input
                type="text"
                value={mModelAnswer}
                onChange={(e) => setMModelAnswer(e.target.value)}
                placeholder="Primary expected answer *"
                className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
              <input
                type="text"
                value={mAcceptedAnswers}
                onChange={(e) => setMAcceptedAnswers(e.target.value)}
                placeholder="Accepted alternative answers (comma-separated, optional)"
                className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                  {mType === 'Short Answer'
                    ? 'Expected Answer *'
                    : 'Model Answer *'}
                </label>
                <textarea
                  rows={mType === 'Long Answer' ? 5 : 3}
                  value={mModelAnswer}
                  onChange={(e) => setMModelAnswer(e.target.value)}
                  placeholder="Provide the ideal reference answer..."
                  className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                  Key Evaluation Points (one per line)
                </label>
                <textarea
                  rows={3}
                  value={mEvaluationPoints}
                  onChange={(e) => setMEvaluationPoints(e.target.value)}
                  placeholder="Clear definition&#10;Worked example&#10;Comparison with alternatives"
                  className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>
              {mType === 'Long Answer' ? (
                <div>
                  <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                    Evaluation Rubric / Marking Scheme
                  </label>
                  <textarea
                    rows={2}
                    value={mMarkingScheme}
                    onChange={(e) => setMMarkingScheme(e.target.value)}
                    placeholder="e.g. Intro (2m) | Architecture (5m) | Case Study (5m) | Evaluation (3m)"
                    className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
              ) : null}
            </div>
          )}

          {mError ? (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2">
              {mError}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2.5 pt-3 border-t border-[#EEF2F7]">
            <button
              type="button"
              onClick={() => handleSaveManual('Draft')}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Save as Draft
            </button>
            <button
              type="button"
              onClick={() => handleSaveManual('Pending Review')}
              className="px-4 py-2 text-sm font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg cursor-pointer"
            >
              Save Pending Review
            </button>
            <button
              type="button"
              onClick={() => handleSaveManual('Approved')}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{editingId ? 'Save & Approve' : 'Add & Approve'}</span>
            </button>
          </div>
        </section>
      )}

      {/* Preview Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`Final Paper Preview — ${exam.title}`}
        description={`${exam.code} · ${exam.subject} · ${exam.durationMinutes} mins · ${stats.totalMarks}/${exam.totalMarks} marks`}
        size="lg"
      >
        <div className="space-y-4">
          {exam.instructions ? (
            <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg p-3.5 text-xs text-slate-600">
              <strong className="text-[#0B1F3A]">Instructions:</strong>{' '}
              {exam.instructions}
            </div>
          ) : null}
          <div className="divide-y divide-[#EEF2F7]">
            {examQuestions.map((q, idx) => (
              <div key={q.id} className="py-3 space-y-1.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-[#0B1F3A]">
                    Q{idx + 1}. {q.text}
                  </p>
                  <span className="text-xs font-mono font-semibold text-[#1D4ED8] whitespace-nowrap">
                    [{q.marks}m]
                  </span>
                </div>
                {(q.type ?? 'MCQ') === 'MCQ' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs text-slate-600 pl-4">
                    {q.options.map((o, oi) => (
                      <span key={oi}>
                        {OPTION_LETTERS[oi]}. {o}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 pl-4">
                    Type: {q.type}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={publishConfirmOpen}
        onClose={() => setPublishConfirmOpen(false)}
        onConfirm={handlePublish}
        title="Publish examination?"
        message={`"${exam.title}" will be published live with ${examQuestions.length} approved question(s) totaling ${exam.totalMarks} marks.`}
        confirmLabel="Publish Exam"
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteQuestion(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        title="Delete question?"
        message="This will remove the selected question from this examination."
        confirmLabel="Delete"
        tone="danger"
      />
    </div>
  );
}
