import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Eye,
  HelpCircle,
  Pencil,
  Plus,
  Rocket,
  Search,
  Trash2,
} from 'lucide-react';
import { ExamRecord, ExamStatus, QuestionRecord } from '../../types/exam';
import { DEPARTMENTS } from '../../data/mockData';
import { generateId } from '../../services/examService';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { StatusBadge } from '../../components/common/StatusBadge';

interface ExamManagementProps {
  exams: ExamRecord[];
  questions: QuestionRecord[];
  autoOpenCreate?: boolean;
  onAutoOpenHandled?: () => void;
  onOpenCreateExam?: () => void;
  onAddExam: (exam: ExamRecord) => void;
  onUpdateExam: (exam: ExamRecord) => void;
  onDeleteExam: (id: string) => void;
  onManageQuestions: (examId: string) => void;
}

const STATUS_TABS: Array<'All' | ExamStatus> = [
  'All',
  'Active',
  'Scheduled',
  'Completed',
  'Draft',
];

const EMPTY_EXAM: Omit<ExamRecord, 'id'> = {
  title: '',
  code: '',
  subject: 'Database Systems',
  department: DEPARTMENTS[0],
  durationMinutes: 30,
  totalMarks: 25,
  passMarks: 12,
  scheduledDate: '2027-01-10',
  scheduledTime: '10:00 AM',
  status: 'Scheduled',
  description: '',
};

export function ExamManagement({
  exams,
  questions,
  autoOpenCreate = false,
  onAutoOpenHandled,
  onOpenCreateExam,
  onAddExam,
  onUpdateExam,
  onDeleteExam,
  onManageQuestions,
}: ExamManagementProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ExamStatus>('All');
  const [sortBy, setSortBy] = useState<'date' | 'title' | 'marks' | 'duration'>('date');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ExamRecord | null>(null);
  const [previewExam, setPreviewExam] = useState<ExamRecord | null>(null);
  const [publishTarget, setPublishTarget] = useState<ExamRecord | null>(null);
  const [form, setForm] = useState(EMPTY_EXAM);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ExamRecord | null>(null);

  const STATUS_LABEL: Record<ExamStatus, string> = {
    Draft: 'Draft',
    Scheduled: 'Published',
    Active: 'Ongoing',
    Completed: 'Completed',
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = exams.filter((exam) => {
      const matchesStatus =
        statusFilter === 'All' || exam.status === statusFilter;
      const matchesSearch =
        !q ||
        exam.title.toLowerCase().includes(q) ||
        exam.subject.toLowerCase().includes(q) ||
        exam.code.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
    if (sortBy === 'title') return [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (sortBy === 'marks') return [...list].sort((a, b) => b.totalMarks - a.totalMarks);
    if (sortBy === 'duration') return [...list].sort((a, b) => b.durationMinutes - a.durationMinutes);
    return [...list].sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate));
  }, [exams, search, statusFilter, sortBy]);

  const openCreate = () => {
    if (onOpenCreateExam) {
      onOpenCreateExam();
      return;
    }
    setEditing(null);
    setForm({
      ...EMPTY_EXAM,
      code: generateId('AD2402'),
    });
    setFormError('');
    setModalOpen(true);
  };

  useEffect(() => {
    if (!autoOpenCreate) return;
    openCreate();
    onAutoOpenHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenCreate]);

  const openEdit = (exam: ExamRecord) => {
    setEditing(exam);
    setForm({
      title: exam.title,
      code: exam.code,
      subject: exam.subject,
      department: exam.department,
      durationMinutes: exam.durationMinutes,
      totalMarks: exam.totalMarks,
      passMarks: exam.passMarks,
      scheduledDate: exam.scheduledDate,
      scheduledTime: exam.scheduledTime,
      status: exam.status,
      description: exam.description,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.subject.trim()) {
      setFormError('Examination title and subject are required.');
      return;
    }
    if (form.durationMinutes < 1 || form.totalMarks < 1) {
      setFormError('Duration and total marks must be positive numbers.');
      return;
    }

    const payload = {
      ...form,
      passMarks: Math.min(form.passMarks, form.totalMarks),
    };

    if (editing) {
      onUpdateExam({ ...editing, ...payload });
    } else {
      onAddExam({
        id: generateId('EX-DB'),
        ...payload,
      });
    }
    setModalOpen(false);
  };

  const getQuestionCount = (examId: string) =>
    questions.filter((q) => q.examId === examId).length;

  return (
    <div className="space-y-5">
      {/* Filter & Actions Bar */}
      <div className="bg-white rounded-xl border border-[#E2E8F2] p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search exam title, code, or subject..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'date' | 'title' | 'marks' | 'duration')
              }
              aria-label="Sort examinations"
              className="px-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
            >
              <option value="date">Sort: Date</option>
              <option value="title">Sort: Title</option>
              <option value="marks">Sort: Marks</option>
              <option value="duration">Sort: Duration</option>
            </select>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B1F3A] hover:bg-[#1A4070] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Examination</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {STATUS_TABS.map((tab) => {
            const count =
              tab === 'All'
                ? exams.length
                : exams.filter((e) => e.status === tab).length;
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-[#F1F5FA] text-slate-600 hover:bg-[#E2E8F2] hover:text-[#0B1F3A]'
                }`}
              >
                {tab === 'All' ? 'All' : STATUS_LABEL[tab]}{' '}
                <span className={active ? 'text-sky-200' : 'text-slate-400'}>
                  ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Exam Cards List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.length === 0 ? (
          <div className="lg:col-span-2 bg-white rounded-xl border border-[#E2E8F2] py-12 text-center">
            <p className="text-sm font-medium text-[#0B1F3A]">
              No examinations found
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Try another filter or create a new examination.
            </p>
          </div>
        ) : (
          filtered.map((exam) => {
            const qCount = getQuestionCount(exam.id);
            return (
              <article
                key={exam.id}
                className="bg-white rounded-xl border border-[#E2E8F2] p-5 flex flex-col justify-between gap-4 hover:border-[#2563EB]/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        {exam.code} · {exam.subject}
                      </p>
                      <h3 className="mt-1 text-base font-semibold font-display text-[#0B1F3A] leading-snug">
                        {exam.title}
                      </h3>
                    </div>
                    <StatusBadge
                      status={exam.status}
                      label={STATUS_LABEL[exam.status]}
                    />
                  </div>

                  {exam.description ? (
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {exam.description}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 tabular-nums pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {exam.durationMinutes} mins
                    </span>
                    <span>·</span>
                    <span className="font-medium text-[#0B1F3A]">
                      {exam.totalMarks} marks
                    </span>
                    <span>·</span>
                    <span>{qCount} MCQs</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {exam.scheduledDate}
                    </span>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-[#EEF2F7] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onManageQuestions(exam.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Manage Questions</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewExam(exam)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-[#F8FAFD] hover:bg-[#E8F1FC] hover:text-[#1D4ED8] rounded-md transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                    {exam.status === 'Draft' ? (
                      <button
                        type="button"
                        onClick={() => setPublishTarget(exam)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors cursor-pointer"
                      >
                        <Rocket className="w-3.5 h-3.5" />
                        <span>Publish</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => openEdit(exam)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-[#F8FAFD] hover:bg-[#E8F1FC] hover:text-[#1D4ED8] rounded-md transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(exam)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-[#F8FAFD] hover:bg-red-50 hover:text-red-600 rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Create / Edit Exam Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Examination' : 'Create Examination'}
        description="Configure duration, total marks, schedule, and publication status."
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="exam-title"
                className="block text-sm font-medium text-[#0B1F3A] mb-1"
              >
                Examination Title
              </label>
              <input
                id="exam-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Database Systems Internal Assessment III"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label
                htmlFor="exam-code"
                className="block text-sm font-medium text-[#0B1F3A] mb-1"
              >
                Exam Code
              </label>
              <input
                id="exam-code"
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="exam-subject"
                className="block text-sm font-medium text-[#0B1F3A] mb-1"
              >
                Subject
              </label>
              <input
                id="exam-subject"
                type="text"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label
                htmlFor="exam-status"
                className="block text-sm font-medium text-[#0B1F3A] mb-1"
              >
                Status
              </label>
              <select
                id="exam-status"
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as ExamStatus })
                }
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                <option value="Active">Active</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Draft">Draft</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="exam-duration"
                className="block text-sm font-medium text-[#0B1F3A] mb-1"
              >
                Duration (min)
              </label>
              <input
                id="exam-duration"
                type="number"
                min={1}
                value={form.durationMinutes}
                onChange={(e) =>
                  setForm({
                    ...form,
                    durationMinutes: Number(e.target.value) || 0,
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label
                htmlFor="exam-total"
                className="block text-sm font-medium text-[#0B1F3A] mb-1"
              >
                Total Marks
              </label>
              <input
                id="exam-total"
                type="number"
                min={1}
                value={form.totalMarks}
                onChange={(e) =>
                  setForm({ ...form, totalMarks: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label
                htmlFor="exam-pass"
                className="block text-sm font-medium text-[#0B1F3A] mb-1"
              >
                Pass Marks
              </label>
              <input
                id="exam-pass"
                type="number"
                min={1}
                value={form.passMarks}
                onChange={(e) =>
                  setForm({ ...form, passMarks: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="exam-date"
                className="block text-sm font-medium text-[#0B1F3A] mb-1"
              >
                Scheduled Date
              </label>
              <input
                id="exam-date"
                type="date"
                value={form.scheduledDate}
                onChange={(e) =>
                  setForm({ ...form, scheduledDate: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label
                htmlFor="exam-time"
                className="block text-sm font-medium text-[#0B1F3A] mb-1"
              >
                Start Time
              </label>
              <input
                id="exam-time"
                type="text"
                value={form.scheduledTime}
                onChange={(e) =>
                  setForm({ ...form, scheduledTime: e.target.value })
                }
                placeholder="10:00 AM"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="exam-desc"
              className="block text-sm font-medium text-[#0B1F3A] mb-1"
            >
              Description / Syllabus
            </label>
            <textarea
              id="exam-desc"
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Topics covered in this examination..."
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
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
              {editing ? 'Save Changes' : 'Create Examination'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(previewExam)}
        onClose={() => setPreviewExam(null)}
        title={previewExam ? `Preview — ${previewExam.title}` : ''}
        description={
          previewExam
            ? `${previewExam.code} · ${previewExam.subject} · ${previewExam.durationMinutes} mins · ${previewExam.totalMarks} marks`
            : undefined
        }
        size="lg"
      >
        {previewExam ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <StatusBadge
                status={previewExam.status}
                label={STATUS_LABEL[previewExam.status]}
              />
              <span className="tabular-nums">
                Scheduled: {previewExam.scheduledDate} ·{' '}
                {previewExam.scheduledTime}
              </span>
            </div>
            {previewExam.instructions ? (
              <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg p-3.5 text-xs text-slate-600">
                <strong className="text-[#0B1F3A]">Instructions:</strong>{' '}
                {previewExam.instructions}
              </div>
            ) : null}
            <div className="divide-y divide-[#EEF2F7] border border-[#E2E8F2] rounded-xl overflow-hidden">
              {questions.filter((q) => q.examId === previewExam.id).length ===
              0 ? (
                <p className="p-6 text-center text-sm text-slate-500">
                  No questions attached to this examination yet. Open Question
                  Studio to add or generate questions.
                </p>
              ) : (
                questions
                  .filter((q) => q.examId === previewExam.id)
                  .map((q, idx) => (
                    <div key={q.id} className="p-4 space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-medium text-[#0B1F3A]">
                          Q{idx + 1}. {q.text}
                        </p>
                        <span className="text-xs font-mono font-semibold text-[#1D4ED8] whitespace-nowrap">
                          {q.marks}m
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {q.type ?? 'MCQ'} · {q.topic} · {q.difficulty} ·{' '}
                        {q.reviewStatus ?? 'Approved'}
                      </p>
                    </div>
                  ))
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const id = previewExam.id;
                  setPreviewExam(null);
                  onManageQuestions(id);
                }}
                className="px-4 py-2 text-xs font-semibold text-[#1D4ED8] bg-[#E8F1FC] hover:bg-[#D4E6FA] rounded-lg cursor-pointer"
              >
                Open Question Studio
              </button>
              <button
                type="button"
                onClick={() => setPreviewExam(null)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(publishTarget)}
        onClose={() => setPublishTarget(null)}
        onConfirm={() => {
          if (publishTarget) {
            onUpdateExam({ ...publishTarget, status: 'Active' });
            setPublishTarget(null);
          }
        }}
        title="Publish examination?"
        message={`Publishing "${publishTarget?.title ?? ''}" makes it live for students with ${
          publishTarget ? getQuestionCount(publishTarget.id) : 0
        } question(s).`}
        confirmLabel="Publish Now"
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteExam(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        title="Delete examination?"
        message={`Are you sure you want to delete "${
          deleteTarget?.title ?? ''
        }"? Linked questions will remain unattached until reassigned.`}
        confirmLabel="Delete Exam"
        tone="danger"
      />
    </div>
  );
}
