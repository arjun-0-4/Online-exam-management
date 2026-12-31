import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  ExamRecord,
  ExamResultRecord,
  PRESET_MARKS,
  QUESTION_TYPES,
  QuestionDifficulty,
  QuestionRecord,
  QuestionType,
  TopicRecord,
} from '../../types/exam';
import { generateId } from '../../services/examService';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { QuestionAnalyticsChart } from './QuestionAnalyticsChart';

interface QuestionManagementProps {
  exams: ExamRecord[];
  questions: QuestionRecord[];
  results: ExamResultRecord[];
  topics?: TopicRecord[];
  selectedExamId?: string;
  initialTopicFilter?: string;
  autoOpenCreate?: boolean;
  onAutoOpenHandled?: () => void;
  onAddQuestion: (q: QuestionRecord) => void;
  onUpdateQuestion: (q: QuestionRecord) => void;
  onDeleteQuestion: (id: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function QuestionManagement({
  exams,
  questions,
  results,
  topics = [],
  selectedExamId = 'All',
  initialTopicFilter = 'All',
  autoOpenCreate = false,
  onAutoOpenHandled,
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
}: QuestionManagementProps) {
  const [examFilter, setExamFilter] = useState<string>(selectedExamId);
  const [subjectFilter, setSubjectFilter] = useState<string>('All');
  const [topicFilter, setTopicFilter] = useState<string>(initialTopicFilter);
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [marksFilter, setMarksFilter] = useState<string>('All');
  const [reviewFilter, setReviewFilter] = useState<string>('All');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<QuestionRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QuestionRecord | null>(null);

  const [formExamId, setFormExamId] = useState(exams[0]?.id ?? '');
  const [qType, setQType] = useState<QuestionType>('MCQ');
  const [text, setText] = useState('');
  const [options, setOptions] = useState<[string, string, string, string]>([
    '',
    '',
    '',
    '',
  ]);
  const [correctIndex, setCorrectIndex] = useState<0 | 1 | 2 | 3>(0);
  const [modelAnswer, setModelAnswer] = useState('');
  const [marks, setMarks] = useState(2);
  const [topic, setTopic] = useState('Normalization');
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>('Medium');
  const [formError, setFormError] = useState('');

  const getExam = (examId: string) => exams.find((e) => e.id === examId);

  const availableSubjects = useMemo(
    () => ['All', ...Array.from(new Set(exams.map((e) => e.subject)))],
    [exams]
  );

  const availableTopics = useMemo(() => {
    const set = new Set<string>();
    questions.forEach((q) => set.add(q.topic));
    topics.forEach((t) => set.add(t.title));
    return ['All', ...Array.from(set).sort()];
  }, [questions, topics]);

  const availableMarks = useMemo(() => {
    const set = new Set<number>(questions.map((q) => q.marks));
    return ['All', ...Array.from(set).sort((a, b) => a - b).map(String)];
  }, [questions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      const exam = exams.find((e) => e.id === item.examId);
      const matchesExam = examFilter === 'All' || item.examId === examFilter;
      const matchesSubject =
        subjectFilter === 'All' || exam?.subject === subjectFilter;
      const matchesTopic =
        topicFilter === 'All' ||
        item.topic.toLowerCase() === topicFilter.toLowerCase();
      const matchesType =
        typeFilter === 'All' || (item.type ?? 'MCQ') === typeFilter;
      const matchesMarks =
        marksFilter === 'All' || String(item.marks) === marksFilter;
      const matchesReview =
        reviewFilter === 'All' ||
        (item.reviewStatus ?? 'Approved') === reviewFilter;
      const matchesSearch =
        !q ||
        item.text.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q);
      return (
        matchesExam &&
        matchesSubject &&
        matchesTopic &&
        matchesType &&
        matchesMarks &&
        matchesReview &&
        matchesSearch
      );
    });
  }, [
    questions,
    exams,
    examFilter,
    subjectFilter,
    topicFilter,
    typeFilter,
    marksFilter,
    reviewFilter,
    search,
  ]);

  const hasActiveFilters =
    examFilter !== 'All' ||
    subjectFilter !== 'All' ||
    topicFilter !== 'All' ||
    typeFilter !== 'All' ||
    marksFilter !== 'All' ||
    reviewFilter !== 'All' ||
    search.trim() !== '';

  const clearFilters = () => {
    setExamFilter('All');
    setSubjectFilter('All');
    setTopicFilter('All');
    setTypeFilter('All');
    setMarksFilter('All');
    setReviewFilter('All');
    setSearch('');
  };

  const totalMarksVisible = useMemo(
    () => filtered.reduce((sum, q) => sum + q.marks, 0),
    [filtered]
  );

  const openAdd = () => {
    setEditing(null);
    setFormExamId(examFilter !== 'All' ? examFilter : exams[0]?.id ?? '');
    setQType('MCQ');
    setText('');
    setOptions(['', '', '', '']);
    setCorrectIndex(0);
    setModelAnswer('');
    setMarks(2);
    setTopic(topicFilter !== 'All' ? topicFilter : topics[0]?.title ?? 'Normalization');
    setDifficulty('Medium');
    setFormError('');
    setModalOpen(true);
  };

  useEffect(() => {
    if (!autoOpenCreate) return;
    openAdd();
    onAutoOpenHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenCreate]);

  const openEdit = (question: QuestionRecord) => {
    setEditing(question);
    setFormExamId(question.examId);
    setQType(question.type ?? 'MCQ');
    setText(question.text);
    setOptions([...question.options] as [string, string, string, string]);
    setCorrectIndex(question.correctIndex);
    setModelAnswer(question.modelAnswer ?? '');
    setMarks(question.marks);
    setTopic(question.topic);
    setDifficulty(question.difficulty);
    setFormError('');
    setModalOpen(true);
  };

  const updateOption = (index: 0 | 1 | 2 | 3, value: string) => {
    const next = [...options] as [string, string, string, string];
    next[index] = value;
    setOptions(next);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formExamId) {
      setFormError('Please select an examination.');
      return;
    }
    if (!text.trim()) {
      setFormError('Question prompt is required.');
      return;
    }
    if (qType === 'MCQ' && options.some((opt) => !opt.trim())) {
      setFormError('All four MCQ options (A–D) are required.');
      return;
    }
    if (
      (qType === 'Fill in the Blanks' ||
        qType === 'Short Answer' ||
        qType === 'Descriptive' ||
        qType === 'Long Answer') &&
      !modelAnswer.trim()
    ) {
      setFormError('Please provide an answer key or model answer.');
      return;
    }
    if (marks < 1) {
      setFormError('Marks must be at least 1.');
      return;
    }

    const matchedTopic = topics.find(
      (t) => t.title.trim().toLowerCase() === topic.trim().toLowerCase()
    );

    const finalOptions: [string, string, string, string] =
      qType === 'MCQ'
        ? [
            options[0].trim(),
            options[1].trim(),
            options[2].trim(),
            options[3].trim(),
          ]
        : qType === 'True/False'
        ? ['True', 'False', 'N/A', 'N/A']
        : ['', '', '', ''];

    const payload: QuestionRecord = {
      ...(editing ?? {}),
      id: editing ? editing.id : generateId('Q'),
      examId: formExamId,
      type: qType,
      text: text.trim(),
      options: finalOptions,
      correctIndex: qType === 'MCQ' || qType === 'True/False' ? correctIndex : 0,
      modelAnswer:
        qType === 'MCQ'
          ? finalOptions[correctIndex]
          : qType === 'True/False'
          ? correctIndex === 0
            ? 'True'
            : 'False'
          : modelAnswer.trim(),
      marks,
      topic: topic.trim() || 'General',
      topicId: matchedTopic?.id,
      unit: matchedTopic?.unit ?? editing?.unit,
      difficulty,
      reviewStatus: editing?.reviewStatus ?? 'Approved',
      source: editing?.source ?? 'Manual',
    };

    if (editing) {
      onUpdateQuestion(payload);
    } else {
      onAddQuestion(payload);
    }
    setModalOpen(false);
  };

  const getExamTitle = (examId: string) =>
    getExam(examId)?.title ?? 'Unassigned';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-[#E2E8F2] p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions, IDs, or topics..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB]"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] bg-[#F1F5FA] rounded-lg cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B1F3A] hover:bg-[#1A4070] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Question</span>
            </button>
          </div>
        </div>

        {/* Multi-Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by subject"
            className="px-3 py-2 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            {availableSubjects.map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? 'All Subjects' : s}
              </option>
            ))}
          </select>

          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            aria-label="Filter by examination"
            className="px-3 py-2 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            <option value="All">All Examinations</option>
            {exams.map((exam) => (
              <option key={exam.id} value={exam.id}>
                {exam.code} — {exam.title}
              </option>
            ))}
          </select>

          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            aria-label="Filter by topic"
            className="px-3 py-2 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            {availableTopics.map((t) => (
              <option key={t} value={t}>
                {t === 'All' ? 'All Topics' : t}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by question type"
            className="px-3 py-2 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            <option value="All">All Question Types</option>
            {QUESTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={marksFilter}
            onChange={(e) => setMarksFilter(e.target.value)}
            aria-label="Filter by marks"
            className="px-3 py-2 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            {availableMarks.map((m) => (
              <option key={m} value={m}>
                {m === 'All' ? 'All Marks' : `${m} ${m === '1' ? 'mark' : 'marks'}`}
              </option>
            ))}
          </select>

          <select
            value={reviewFilter}
            onChange={(e) => setReviewFilter(e.target.value)}
            aria-label="Filter by review status"
            className="px-3 py-2 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Approved">Approved</option>
          </select>
        </div>
      </div>

      {/* Topic Analytics Chart (Recharts) */}
      <QuestionAnalyticsChart questions={filtered} results={results} />

      {/* Summary Line */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500">
        <span className="tabular-nums">
          {filtered.length} questions listed · {totalMarksVisible} total marks
        </span>
        <span>Correct options are highlighted in green</span>
      </div>

      {/* Question Cards */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E2E8F2] py-12 text-center space-y-2">
            <p className="text-sm font-medium text-[#0B1F3A]">
              No questions found
            </p>
            <p className="text-xs text-slate-500">
              Try clearing filters or add a new question to the bank.
            </p>
          </div>
        ) : (
          filtered.map((question, idx) => (
            <article
              key={question.id}
              className="bg-white rounded-xl border border-[#E2E8F2] p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 tabular-nums">
                    <span className="font-mono font-semibold text-[#1D4ED8]">
                      Q{idx + 1} · {question.id}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#F1F5FA] text-[#0B1F3A] font-medium">
                      {question.type ?? 'MCQ'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-medium ${
                        (question.source ?? 'Manual') === 'AI'
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {(question.source ?? 'Manual') === 'AI' ? 'AI' : 'Manual'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-semibold ${
                        (question.reviewStatus ?? 'Approved') === 'Approved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {question.reviewStatus ?? 'Approved'}
                    </span>
                    <span>·</span>
                    <span>{question.topic}</span>
                    <span>·</span>
                    <span>{question.difficulty}</span>
                    <span>·</span>
                    <span className="font-medium text-[#0B1F3A]">
                      {question.marks} {question.marks === 1 ? 'mark' : 'marks'}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-medium text-[#0B1F3A] leading-relaxed">
                    {question.text}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Exam: {getExamTitle(question.examId)}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateQuestion({
                        ...question,
                        reviewStatus:
                          (question.reviewStatus ?? 'Approved') === 'Approved'
                            ? 'Draft'
                            : 'Approved',
                      })
                    }
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      (question.reviewStatus ?? 'Approved') === 'Approved'
                        ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    {(question.reviewStatus ?? 'Approved') === 'Approved'
                      ? 'Set Draft'
                      : 'Approve'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(question)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-[#F8FAFD] hover:bg-[#E8F1FC] hover:text-[#1D4ED8] rounded-md transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(question)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-[#F8FAFD] hover:bg-red-50 hover:text-red-600 rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              {(question.type ?? 'MCQ') === 'MCQ' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {question.options.map((opt, optIdx) => {
                    const isCorrect = optIdx === question.correctIndex;
                    return (
                      <div
                        key={`${question.id}-opt-${optIdx}`}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm border ${
                          isCorrect
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 font-medium'
                            : 'bg-[#F8FAFD] border-[#E2E8F2] text-slate-700'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded text-xs font-mono font-semibold flex items-center justify-center shrink-0 ${
                            isCorrect
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white border border-[#E2E8F2] text-slate-600'
                          }`}
                        >
                          {OPTION_LETTERS[optIdx]}
                        </span>
                        <span className="flex-1 min-w-0">{opt}</span>
                        {isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed">
                  <strong className="text-[#0B1F3A]">
                    Answer Key / Model Answer:
                  </strong>{' '}
                  {question.modelAnswer || 'Not provided'}
                </div>
              )}
            </article>
          ))
        )}
      </div>

      {/* Add / Edit Question Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Question' : 'Add Question'}
        description="Supports MCQ, True/False, Fill in the Blanks, Short Answer, Descriptive, and Long Answer."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Assign to Examination
              </label>
              <select
                value={formExamId}
                onChange={(e) => setFormExamId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                {exams.map((exam) => (
                  <option key={exam.id} value={exam.id}>
                    {exam.code} — {exam.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Question Type
              </label>
              <select
                value={qType}
                onChange={(e) => setQType(e.target.value as QuestionType)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                {QUESTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Topic (linked)
              </label>
              <input
                list="qb-topic-options"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Normalization"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              <datalist id="qb-topic-options">
                {topics.map((t) => (
                  <option key={t.id} value={t.title} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Marks
              </label>
              <input
                list="qb-mark-presets"
                type="number"
                min={1}
                max={100}
                value={marks}
                onChange={(e) => setMarks(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              <datalist id="qb-mark-presets">
                {PRESET_MARKS.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as QuestionDifficulty)
                }
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
              Question Text
            </label>
            <textarea
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your question prompt here..."
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          {qType === 'MCQ' ? (
            <div className="space-y-2.5">
              <p className="text-sm font-medium text-[#0B1F3A]">
                Answer Options (select the correct option)
              </p>
              {([0, 1, 2, 3] as const).map((idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="correct-answer"
                    checked={correctIndex === idx}
                    onChange={() => setCorrectIndex(idx)}
                    aria-label={`Mark option ${OPTION_LETTERS[idx]} as correct`}
                    className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                  />
                  <span className="w-7 h-7 rounded-md bg-[#F1F5FA] border border-[#E2E8F2] text-xs font-mono font-semibold text-[#0B1F3A] flex items-center justify-center shrink-0">
                    {OPTION_LETTERS[idx]}
                  </span>
                  <input
                    type="text"
                    value={options[idx]}
                    onChange={(e) => updateOption(idx, e.target.value)}
                    placeholder={`Option ${OPTION_LETTERS[idx]}`}
                    className={`flex-1 px-3 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#2563EB] ${
                      correctIndex === idx
                        ? 'border-emerald-300 bg-emerald-50/40'
                        : 'border-[#CBD5E1] bg-white'
                    }`}
                  />
                </div>
              ))}
            </div>
          ) : qType === 'True/False' ? (
            <div className="flex gap-3">
              {(['True', 'False'] as const).map((lbl, idx) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => setCorrectIndex(idx as 0 | 1)}
                  className={`px-5 py-2 text-sm font-semibold rounded-lg border cursor-pointer ${
                    correctIndex === idx
                      ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white'
                      : 'bg-white border-[#E2E8F2] text-slate-700'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                {qType === 'Fill in the Blanks'
                  ? 'Correct Answer Key'
                  : 'Model Answer / Marking Rubric'}
              </label>
              <textarea
                rows={qType === 'Fill in the Blanks' ? 1 : 3}
                value={modelAnswer}
                onChange={(e) => setModelAnswer(e.target.value)}
                placeholder="Expected answer or key grading points..."
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          )}

          {formError ? (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end gap-3 pt-3 border-t border-[#E2E8F2]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-[#E2E8F2] rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg cursor-pointer"
            >
              {editing ? 'Save Question' : 'Add Question'}
            </button>
          </div>
        </form>
      </Modal>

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
        message="This will remove the selected question from the question bank."
        confirmLabel="Delete Question"
        tone="danger"
      />
    </div>
  );
}
