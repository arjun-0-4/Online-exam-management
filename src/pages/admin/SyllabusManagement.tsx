import React, { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Eye,
  FileText,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Tags,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  SubjectSyllabusRecord,
  SyllabusStatus,
  TopicRecord,
} from '../../types/exam';
import { DEPARTMENTS } from '../../data/mockData';
import { generateId } from '../../services/examService';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { StatusBadge } from '../../components/common/StatusBadge';

interface SyllabusManagementProps {
  syllabi: SubjectSyllabusRecord[];
  topics: TopicRecord[];
  onAddSyllabus: (syllabus: SubjectSyllabusRecord) => void;
  onUpdateSyllabus: (syllabus: SubjectSyllabusRecord) => void;
  onDeleteSyllabus: (id: string) => void;
  onOpenTopicsForSyllabus: (syllabusId: string) => void;
}

const YEARS = ['I Year', 'II Year', 'III Year', 'IV Year'] as const;
const SEMESTERS = [
  'Semester I',
  'Semester II',
  'Semester III',
  'Semester IV',
  'Semester V',
  'Semester VI',
  'Semester VII',
  'Semester VIII',
] as const;

export function SyllabusManagement({
  syllabi,
  topics,
  onAddSyllabus,
  onUpdateSyllabus,
  onDeleteSyllabus,
  onOpenTopicsForSyllabus,
}: SyllabusManagementProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | SyllabusStatus>('All');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SubjectSyllabusRecord | null>(null);
  const [viewing, setViewing] = useState<SubjectSyllabusRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SubjectSyllabusRecord | null>(
    null
  );

  // Form state
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [course, setCourse] = useState('B.Tech AI & DS');
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]);
  const [year, setYear] = useState<string>('II Year');
  const [semester, setSemester] = useState<string>('Semester IV');
  const [status, setStatus] = useState<SyllabusStatus>('Published');
  const [description, setDescription] = useState('');
  const [syllabusText, setSyllabusText] = useState('');
  const [syllabusFileName, setSyllabusFileName] = useState('');
  const [uploadNote, setUploadNote] = useState('');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return syllabi.filter((item) => {
      const matchesYear = yearFilter === 'All' || item.year === yearFilter;
      const matchesStatus =
        statusFilter === 'All' || item.status === statusFilter;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        (item.course ?? '').toLowerCase().includes(q) ||
        (item.description ?? '').toLowerCase().includes(q) ||
        item.syllabusText.toLowerCase().includes(q);
      return matchesYear && matchesStatus && matchesSearch;
    });
  }, [syllabi, search, yearFilter, statusFilter]);

  const getTopicCount = (syllabusId: string) =>
    topics.filter((t) => t.syllabusId === syllabusId).length;

  const openCreate = () => {
    setEditing(null);
    setCode(generateId('AD24'));
    setName('');
    setCourse('B.Tech AI & DS');
    setDepartment(DEPARTMENTS[0]);
    setYear('II Year');
    setSemester('Semester IV');
    setStatus('Published');
    setDescription('');
    setSyllabusText('');
    setSyllabusFileName('');
    setUploadNote('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (item: SubjectSyllabusRecord) => {
    setEditing(item);
    setCode(item.code);
    setName(item.name);
    setCourse(item.course ?? 'B.Tech AI & DS');
    setDepartment(item.department);
    setYear(item.year);
    setSemester(item.semester);
    setStatus(item.status);
    setDescription(item.description ?? '');
    setSyllabusText(item.syllabusText);
    setSyllabusFileName(item.syllabusFileName ?? '');
    setUploadNote('');
    setFormError('');
    setModalOpen(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSyllabusFileName(file.name);
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (['txt', 'md', 'csv', 'json'].includes(ext)) {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        setSyllabusText((prev) =>
          prev.trim() ? `${prev.trim()}\n\n${text.trim()}` : text.trim()
        );
        setUploadNote(`Loaded text from "${file.name}" into syllabus content.`);
      };
      reader.readAsText(file);
    } else {
      setUploadNote(
        `Attached "${file.name}" as reference metadata. Cloud file storage and PDF/DOCX parsing require a backend API; paste key text below to display to students.`
      );
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) {
      setFormError('Subject name and code are required.');
      return;
    }
    if (!syllabusText.trim()) {
      setFormError('Please enter or upload syllabus content.');
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const payload: SubjectSyllabusRecord = {
      id: editing?.id ?? generateId('SYL'),
      code: code.trim(),
      name: name.trim(),
      course: course.trim() || 'B.Tech AI & DS',
      department,
      year,
      semester,
      status,
      description: description.trim(),
      syllabusText: syllabusText.trim(),
      syllabusFileName: syllabusFileName || undefined,
      updatedAt: today,
      units: editing?.units ?? [],
    };

    if (editing) {
      onUpdateSyllabus(payload);
    } else {
      onAddSyllabus(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
          <p className="text-xs font-medium text-slate-500">Total Syllabi</p>
          <p className="mt-1.5 text-2xl font-bold font-display text-[#0B1F3A] tabular-nums">
            {syllabi.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
          <p className="text-xs font-medium text-slate-500">Published</p>
          <p className="mt-1.5 text-2xl font-bold font-display text-emerald-700 tabular-nums">
            {syllabi.filter((s) => s.status === 'Published').length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
          <p className="text-xs font-medium text-slate-500">Drafts</p>
          <p className="mt-1.5 text-2xl font-bold font-display text-amber-700 tabular-nums">
            {syllabi.filter((s) => s.status === 'Draft').length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
          <p className="text-xs font-medium text-slate-500">Linked Topics</p>
          <p className="mt-1.5 text-2xl font-bold font-display text-[#1D4ED8] tabular-nums">
            {topics.length}
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-[#E2E8F2] p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search subject, code, course, or content..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB]"
              />
            </div>

            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              aria-label="Filter by year"
              className="px-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
            >
              <option value="All">All Years</option>
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'All' | SyllabusStatus)
              }
              aria-label="Filter by status"
              className="px-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
            >
              <option value="All">All Statuses</option>
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
              <option value="Archived">Archived</option>
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center p-1 bg-[#F1F5FA] border border-[#E2E8F2] rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                aria-label="Card view"
                className={`p-1.5 rounded-md cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-500 hover:text-[#0B1F3A]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Table view"
                className={`p-1.5 rounded-md cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-500 hover:text-[#0B1F3A]'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F3A] hover:bg-[#1A4070] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Syllabus</span>
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-12 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-[#0B1F3A]">
            No syllabus entries found
          </p>
          <p className="text-xs text-slate-500">
            Adjust your filters or add a new subject syllabus.
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const tCount = getTopicCount(item.id);
            return (
              <article
                key={item.id}
                className="bg-white rounded-xl border border-[#E2E8F2] p-5 flex flex-col justify-between gap-4 hover:border-[#2563EB]/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-mono text-[#1D4ED8] font-medium tabular-nums">
                        {item.code} · {item.course ?? 'B.Tech AI & DS'}
                      </p>
                      <h3 className="mt-1 text-base font-semibold font-display text-[#0B1F3A]">
                        {item.name}
                      </h3>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>

                  {item.description ? (
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span>{item.year}</span>
                    <span>·</span>
                    <span>{item.semester}</span>
                    <span>·</span>
                    <span className="font-medium text-[#0B1F3A] tabular-nums">
                      {tCount} {tCount === 1 ? 'topic' : 'topics'}
                    </span>
                    {item.syllabusFileName ? (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-[#1D4ED8]">
                          <FileText className="w-3.5 h-3.5" />
                          <span className="truncate max-w-[160px]">
                            {item.syllabusFileName}
                          </span>
                        </span>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="pt-3.5 border-t border-[#EEF2F7] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenTopicsForSyllabus(item.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] cursor-pointer"
                  >
                    <Tags className="w-3.5 h-3.5" />
                    <span>Manage Topics</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewing(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-[#F8FAFD] hover:bg-[#E8F1FC] hover:text-[#1D4ED8] rounded-md cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-[#F8FAFD] hover:bg-[#E8F1FC] hover:text-[#1D4ED8] rounded-md cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-[#F8FAFD] hover:bg-red-50 hover:text-red-600 rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-[#E2E8F2] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-[#F8FAFD] border-b border-[#E2E8F2] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">Subject</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Year / Sem</th>
                  <th className="py-3 px-4 text-right">Topics</th>
                  <th className="py-3 px-4">Updated</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7] text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAFD]">
                    <td className="py-3.5 px-6">
                      <p className="font-medium text-[#0B1F3A]">{item.name}</p>
                      <p className="text-xs font-mono text-slate-500">
                        {item.code}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {item.course ?? 'B.Tech AI & DS'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      {item.year} · {item.semester}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[#0B1F3A] tabular-nums">
                      {getTopicCount(item.id)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-xs tabular-nums whitespace-nowrap">
                      {item.updatedAt}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="py-3.5 px-6">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setViewing(item)}
                          aria-label={`View ${item.name}`}
                          className="p-1.5 text-slate-500 hover:text-[#1D4ED8] hover:bg-[#E8F1FC] rounded-md cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          aria-label={`Edit ${item.name}`}
                          className="p-1.5 text-slate-500 hover:text-[#1D4ED8] hover:bg-[#E8F1FC] rounded-md cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Delete ${item.name}`}
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.code} — ${viewing.name}` : ''}
        description={
          viewing
            ? `${viewing.course ?? 'B.Tech AI & DS'} · ${viewing.department} · ${viewing.year} · ${viewing.semester}`
            : undefined
        }
        size="lg"
      >
        {viewing ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={viewing.status} />
              <span className="text-xs text-slate-500 tabular-nums">
                Last updated: {viewing.updatedAt}
              </span>
            </div>

            {viewing.description ? (
              <div className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg p-3.5 text-sm text-slate-700 leading-relaxed">
                {viewing.description}
              </div>
            ) : null}

            {viewing.syllabusFileName ? (
              <p className="inline-flex items-center gap-2 text-xs font-medium text-[#1D4ED8] bg-[#E8F1FC] border border-[#C7DCF8] rounded-lg px-3 py-2">
                <FileText className="w-4 h-4 shrink-0" />
                <span>Reference document: {viewing.syllabusFileName} (metadata only in demo mode)</span>
              </p>
            ) : null}

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Syllabus Content
              </h4>
              <pre className="whitespace-pre-wrap font-sans text-sm text-[#0B1F3A] bg-white border border-[#E2E8F2] rounded-xl p-4 leading-relaxed">
                {viewing.syllabusText}
              </pre>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#EEF2F7]">
              <button
                type="button"
                onClick={() => {
                  const id = viewing.id;
                  setViewing(null);
                  onOpenTopicsForSyllabus(id);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#1D4ED8] bg-[#E8F1FC] hover:bg-[#D4E6FA] rounded-lg cursor-pointer"
              >
                <Tags className="w-4 h-4" />
                <span>View Linked Topics</span>
              </button>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Syllabus Entry' : 'Add New Syllabus'}
        description="Published syllabi are immediately visible (read-only) to assigned students."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Subject Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Database Systems"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Subject Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="AD2402"
                className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Course / Program
              </label>
              <input
                type="text"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                placeholder="B.Tech AI & DS"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Year
              </label>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Semester
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as SyllabusStatus)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
              Short Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief course overview for students and faculty..."
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          {/* Upload */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed border-[#93B9EC] bg-[#F8FAFD]">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#0B1F3A]">
                {syllabusFileName
                  ? `File: ${syllabusFileName}`
                  : 'Upload syllabus document (optional)'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Reads .txt/.md/.csv/.json locally; .pdf/.docx saved as reference
                metadata.
              </p>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.csv,.json,.pdf,.doc,.docx"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-[#CBD5E1] rounded-lg hover:border-[#2563EB] cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Choose File</span>
              </button>
            </div>
          </div>

          {uploadNote ? (
            <p className="text-xs text-[#1D4ED8] bg-[#E8F1FC] border border-[#C7DCF8] rounded-lg px-3 py-2">
              {uploadNote}
            </p>
          ) : null}

          <div>
            <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
              Syllabus Content <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={5}
              value={syllabusText}
              onChange={(e) => setSyllabusText(e.target.value)}
              placeholder="Unit I - ...\nUnit II - ..."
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
              {editing ? 'Save Changes' : 'Create Syllabus'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteSyllabus(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        title="Delete syllabus entry?"
        message={`Are you sure you want to delete "${deleteTarget?.name ?? ''}"? Topics linked to this syllabus will remain available until reassigned or deleted.`}
        confirmLabel="Delete Syllabus"
        tone="danger"
      />
    </div>
  );
}
