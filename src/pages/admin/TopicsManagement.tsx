import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Eye,
  HelpCircle,
  Pencil,
  Plus,
  Search,
  Tags,
  Trash2,
} from 'lucide-react';
import {
  QuestionRecord,
  SubjectSyllabusRecord,
  TopicRecord,
} from '../../types/exam';
import { generateId } from '../../services/examService';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

interface TopicsManagementProps {
  syllabi: SubjectSyllabusRecord[];
  topics: TopicRecord[];
  questions: QuestionRecord[];
  initialSyllabusFilter?: string;
  onAddTopic: (topic: TopicRecord) => void;
  onUpdateTopic: (topic: TopicRecord) => void;
  onDeleteTopic: (id: string) => void;
  onViewQuestionsForTopic: (topicTitle: string) => void;
}

const UNIT_OPTIONS = [
  'Unit I',
  'Unit II',
  'Unit III',
  'Unit IV',
  'Unit V',
  'Unit VI',
  'Module 1',
  'Module 2',
];

export function TopicsManagement({
  syllabi,
  topics,
  questions,
  initialSyllabusFilter = 'All',
  onAddTopic,
  onUpdateTopic,
  onDeleteTopic,
  onViewQuestionsForTopic,
}: TopicsManagementProps) {
  const [search, setSearch] = useState('');
  const [syllabusFilter, setSyllabusFilter] = useState(initialSyllabusFilter);
  const [unitFilter, setUnitFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TopicRecord | null>(null);
  const [viewing, setViewing] = useState<TopicRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TopicRecord | null>(null);

  // Form state
  const [syllabusId, setSyllabusId] = useState(syllabi[0]?.id ?? '');
  const [unit, setUnit] = useState('Unit I');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subtopicsInput, setSubtopicsInput] = useState('');
  const [formError, setFormError] = useState('');

  const getQuestionCount = (topic: TopicRecord) =>
    questions.filter(
      (q) =>
        q.topicId === topic.id ||
        q.topic.trim().toLowerCase() === topic.title.trim().toLowerCase()
    ).length;

  const getSyllabus = (id: string) => syllabi.find((s) => s.id === id);

  const availableUnits = useMemo(() => {
    const set = new Set<string>(topics.map((t) => t.unit));
    return ['All', ...Array.from(set).sort()];
  }, [topics]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return topics.filter((t) => {
      const matchesSyllabus =
        syllabusFilter === 'All' || t.syllabusId === syllabusFilter;
      const matchesUnit = unitFilter === 'All' || t.unit === unitFilter;
      const matchesSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.subtopics.some((st) => st.toLowerCase().includes(q));
      return matchesSyllabus && matchesUnit && matchesSearch;
    });
  }, [topics, search, syllabusFilter, unitFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, TopicRecord[]>();
    for (const topic of filtered) {
      const key = `${topic.subject} — ${topic.unit}`;
      const list = map.get(key) ?? [];
      list.push(topic);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const totalLinkedQuestions = useMemo(
    () => topics.reduce((sum, t) => sum + getQuestionCount(t), 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topics, questions]
  );

  const openCreate = () => {
    setEditing(null);
    setSyllabusId(
      syllabusFilter !== 'All' ? syllabusFilter : syllabi[0]?.id ?? ''
    );
    setUnit('Unit I');
    setTitle('');
    setDescription('');
    setSubtopicsInput('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (topic: TopicRecord) => {
    setEditing(topic);
    setSyllabusId(topic.syllabusId);
    setUnit(topic.unit);
    setTitle(topic.title);
    setDescription(topic.description);
    setSubtopicsInput(topic.subtopics.join(', '));
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Topic title is required.');
      return;
    }
    const syl = getSyllabus(syllabusId);
    if (!syl) {
      setFormError('Please link this topic to a valid syllabus.');
      return;
    }

    const subtopics = subtopicsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: TopicRecord = {
      id: editing?.id ?? generateId('TOP'),
      syllabusId: syl.id,
      subject: syl.name,
      unit: unit.trim() || 'Unit I',
      title: title.trim(),
      description: description.trim(),
      subtopics,
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    if (editing) {
      onUpdateTopic(payload);
    } else {
      onAddTopic(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
          <p className="text-xs font-medium text-slate-500">Total Topics</p>
          <p className="mt-1.5 text-2xl font-bold font-display text-[#0B1F3A] tabular-nums">
            {topics.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
          <p className="text-xs font-medium text-slate-500">Subjects Covered</p>
          <p className="mt-1.5 text-2xl font-bold font-display text-[#1D4ED8] tabular-nums">
            {new Set(topics.map((t) => t.syllabusId)).size}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
          <p className="text-xs font-medium text-slate-500">Units / Modules</p>
          <p className="mt-1.5 text-2xl font-bold font-display text-[#0B1F3A] tabular-nums">
            {new Set(topics.map((t) => `${t.syllabusId}:${t.unit}`)).size}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
          <p className="text-xs font-medium text-slate-500">Mapped Questions</p>
          <p className="mt-1.5 text-2xl font-bold font-display text-emerald-700 tabular-nums">
            {totalLinkedQuestions}
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-[#E2E8F2] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topic, subtopic, or subject..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB]"
            />
          </div>

          <select
            value={syllabusFilter}
            onChange={(e) => setSyllabusFilter(e.target.value)}
            aria-label="Filter by syllabus"
            className="px-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            <option value="All">All Syllabi / Subjects</option>
            {syllabi.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>

          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            aria-label="Filter by unit"
            className="px-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            {availableUnits.map((u) => (
              <option key={u} value={u}>
                {u === 'All' ? 'All Units / Modules' : u}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          disabled={syllabi.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B1F3A] hover:bg-[#1A4070] disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Topic</span>
        </button>
      </div>

      {/* Grouped Topics */}
      {grouped.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-12 text-center space-y-2">
          <Tags className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-[#0B1F3A]">
            No topics match your filters
          </p>
          <p className="text-xs text-slate-500">
            Add a topic linked to any syllabus subject to organize your question
            bank.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map(([groupLabel, items]) => (
            <section
              key={groupLabel}
              className="bg-white rounded-xl border border-[#E2E8F2] overflow-hidden"
            >
              <div className="px-5 py-3.5 bg-[#F8FAFD] border-b border-[#E2E8F2] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
                  <h3 className="text-sm font-semibold font-display text-[#0B1F3A]">
                    {groupLabel}
                  </h3>
                </div>
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  {items.length} {items.length === 1 ? 'topic' : 'topics'}
                </span>
              </div>

              <div className="divide-y divide-[#EEF2F7]">
                {items.map((topic) => {
                  const qCount = getQuestionCount(topic);
                  const syl = getSyllabus(topic.syllabusId);
                  return (
                    <div
                      key={topic.id}
                      className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F8FAFD]/60 transition-colors"
                    >
                      <div className="space-y-2 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#0B1F3A]">
                            {topic.title}
                          </span>
                          <span className="px-2 py-0.5 text-[11px] font-mono rounded bg-[#E8F1FC] text-[#1D4ED8] font-medium">
                            {syl?.code ?? 'LINKED'}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md tabular-nums ${
                              qCount > 0
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            <HelpCircle className="w-3 h-3" />
                            {qCount} {qCount === 1 ? 'question' : 'questions'}
                          </span>
                        </div>

                        {topic.description ? (
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {topic.description}
                          </p>
                        ) : null}

                        {topic.subtopics.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {topic.subtopics.map((st) => (
                              <span
                                key={st}
                                className="px-2 py-0.5 text-[11px] rounded bg-[#F1F5FA] text-slate-600 border border-[#E2E8F2]"
                              >
                                {st}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onViewQuestionsForTopic(topic.title)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] bg-[#E8F1FC] hover:bg-[#D4E6FA] rounded-md cursor-pointer whitespace-nowrap"
                        >
                          <span>Questions</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewing(topic)}
                          aria-label={`View ${topic.title}`}
                          className="p-1.5 text-slate-500 hover:text-[#1D4ED8] hover:bg-[#E8F1FC] rounded-md cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(topic)}
                          aria-label={`Edit ${topic.title}`}
                          className="p-1.5 text-slate-500 hover:text-[#1D4ED8] hover:bg-[#E8F1FC] rounded-md cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(topic)}
                          aria-label={`Delete ${topic.title}`}
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* View Topic Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.title ?? ''}
        description={
          viewing ? `${viewing.subject} · ${viewing.unit}` : undefined
        }
        size="md"
      >
        {viewing ? (
          <div className="space-y-4">
            <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg p-3.5 text-sm text-slate-700 leading-relaxed">
              {viewing.description || 'No description provided.'}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
                Subtopics
              </p>
              {viewing.subtopics.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {viewing.subtopics.map((st) => (
                    <span
                      key={st}
                      className="px-2.5 py-1 text-xs rounded-md bg-[#E8F1FC] text-[#1D4ED8] font-medium"
                    >
                      {st}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No subtopics added.</p>
              )}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-[#EEF2F7]">
              <span>Linked questions: {getQuestionCount(viewing)}</span>
              <span>Updated: {viewing.updatedAt}</span>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Add / Edit Topic Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Topic' : 'Add New Topic'}
        description="Link topics to a syllabus and group them by unit or module."
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Linked Syllabus <span className="text-red-500">*</span>
              </label>
              <select
                value={syllabusId}
                onChange={(e) => setSyllabusId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                {syllabi.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Unit / Module
              </label>
              <input
                list="unit-suggestions"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Unit I"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              <datalist id="unit-suggestions">
                {UNIT_OPTIONS.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
              Topic Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Functional Dependencies & BCNF"
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summary of concepts covered in this topic..."
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
              Subtopics (comma-separated)
            </label>
            <input
              type="text"
              value={subtopicsInput}
              onChange={(e) => setSubtopicsInput(e.target.value)}
              placeholder="e.g. 1NF, 2NF, 3NF, BCNF, Lossless Join"
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          {formError ? (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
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
              {editing ? 'Save Changes' : 'Add Topic'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteTopic(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        title="Delete topic?"
        message={`Are you sure you want to delete "${deleteTarget?.title ?? ''}"? Questions tagged with this topic name will stay in the question bank.`}
        confirmLabel="Delete Topic"
        tone="danger"
      />
    </div>
  );
}
