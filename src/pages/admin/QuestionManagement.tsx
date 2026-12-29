import React, { useMemo, useState } from 'react';
import { CheckCircle2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ExamRecord, ExamResultRecord, QuestionRecord } from '../../types/exam';
import { generateId } from '../../services/examService';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { QuestionAnalyticsChart } from './QuestionAnalyticsChart';

interface QuestionManagementProps {
  exams: ExamRecord[];
  questions: QuestionRecord[];
  results: ExamResultRecord[];
  selectedExamId?: string;
  onAddQuestion: (q: QuestionRecord) => void;
  onUpdateQuestion: (q: QuestionRecord) => void;
  onDeleteQuestion: (id: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function QuestionManagement({
  exams,
  questions,
  results,
  selectedExamId = 'All',
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
}: QuestionManagementProps) {
  const [examFilter, setExamFilter] = useState<string>(selectedExamId);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<QuestionRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QuestionRecord | null>(null);

  const [formExamId, setFormExamId] = useState(exams[0]?.id ?? '');
  const [text, setText] = useState('');
  const [options, setOptions] = useState<[string, string, string, string]>([
    '',
    '',
    '',
    '',
  ]);
  const [correctIndex, setCorrectIndex] = useState<0 | 1 | 2 | 3>(0);
  const [marks, setMarks] = useState(2);
  const [topic, setTopic] = useState('SQL Queries');
  const [difficulty, setDifficulty] =
    useState<QuestionRecord['difficulty']>('Medium');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      const matchesExam = examFilter === 'All' || item.examId === examFilter;
      const matchesSearch =
        !q ||
        item.text.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q);
      return matchesExam && matchesSearch;
    });
  }, [questions, examFilter, search]);

  const totalMarksVisible = useMemo(
    () => filtered.reduce((sum, q) => sum + q.marks, 0),
    [filtered]
  );

  const openAdd = () => {
    setEditing(null);
    setFormExamId(examFilter !== 'All' ? examFilter : exams[0]?.id ?? '');
    setText('');
    setOptions(['', '', '', '']);
    setCorrectIndex(0);
    setMarks(2);
    setTopic('Normalization');
    setDifficulty('Medium');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (question: QuestionRecord) => {
    setEditing(question);
    setFormExamId(question.examId);
    setText(question.text);
    setOptions([...question.options] as [string, string, string, string]);
    setCorrectIndex(question.correctIndex);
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
    if (options.some((opt) => !opt.trim())) {
      setFormError('All four MCQ options (A–D) are required.');
      return;
    }
    if (marks < 1) {
      setFormError('Marks must be at least 1.');
      return;
    }

    const payload: QuestionRecord = {
      id: editing ? editing.id : generateId('Q'),
      examId: formExamId,
      text: text.trim(),
      options: [
        options[0].trim(),
        options[1].trim(),
        options[2].trim(),
        options[3].trim(),
      ],
      correctIndex,
      marks,
      topic: topic.trim() || 'General',
      difficulty,
    };

    if (editing) {
      onUpdateQuestion(payload);
    } else {
      onAddQuestion(payload);
    }
    setModalOpen(false);
  };

  const getExamTitle = (examId: string) =>
    exams.find((e) => e.id === examId)?.title ?? 'Unassigned';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-[#E2E8F2] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions or topics..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            aria-label="Filter by examination"
            className="px-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:bg-white focus:border-[#2563EB] max-w-xs"
          >
            <option value="All">All Examinations</option>
            {exams.map((exam) => (
              <option key={exam.id} value={exam.id}>
                {exam.code} — {exam.title}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B1F3A] hover:bg-[#1A4070] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add MCQ Question</span>
        </button>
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
          <div className="bg-white rounded-xl border border-[#E2E8F2] py-12 text-center">
            <p className="text-sm font-medium text-[#0B1F3A]">
              No questions found
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Add a multiple-choice question to build this examination bank.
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
            </article>
          ))
        )}
      </div>

      {/* Add / Edit Question Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit MCQ Question' : 'Add MCQ Question'}
        description="Provide four answer options, mark the correct choice, and assign marks."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="q-exam"
                className="block text-sm font-medium text-[#0B1F3A] mb-1"
              >
                Assign to Examination
              </label>
              <select
                id="q-exam"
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
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="q-marks"
                  className="block text-sm font-medium text-[#0B1F3A] mb-1"
                >
                  Marks
                </label>
                <input
                  id="q-marks"
                  type="number"
                  min={1}
                  max={20}
                  value={marks}
                  onChange={(e) => setMarks(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label
                  htmlFor="q-difficulty"
                  className="block text-sm font-medium text-[#0B1F3A] mb-1"
                >
                  Difficulty
                </label>
                <select
                  id="q-difficulty"
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as QuestionRecord['difficulty'])
                  }
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="q-topic"
              className="block text-sm font-medium text-[#0B1F3A] mb-1"
            >
              Topic
            </label>
            <input
              id="q-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Normalization, SQL Joins, ACID Properties"
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label
              htmlFor="q-text"
              className="block text-sm font-medium text-[#0B1F3A] mb-1"
            >
              Question Text
            </label>
            <textarea
              id="q-text"
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your multiple-choice question here..."
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="space-y-2.5">
            <p className="text-sm font-medium text-[#0B1F3A]">
              Answer Options (select the radio button for the correct answer)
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
        message="This will remove the selected MCQ from the question bank."
        confirmLabel="Delete Question"
        tone="danger"
      />
    </div>
  );
}
