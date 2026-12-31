import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FileText,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { ExamRecord, SyllabusTopic } from '../../types/exam';
import { DEPARTMENTS } from '../../data/mockData';
import { generateId } from '../../services/examService';

interface CreateExamPageProps {
  onCancel: () => void;
  onContinueToQuestions: (exam: ExamRecord) => void;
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

export function CreateExamPage({
  onCancel,
  onContinueToQuestions,
}: CreateExamPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState('');
  const [code, setCode] = useState(() => generateId('AD2402'));
  const [subject, setSubject] = useState('Database Systems');
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]);
  const [year, setYear] = useState<string>('II Year');
  const [semester, setSemester] = useState<string>('Semester IV');
  const [scheduledDate, setScheduledDate] = useState('2027-01-15');
  const [scheduledTime, setScheduledTime] = useState('10:00 AM');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [totalMarks, setTotalMarks] = useState(20);
  const [passMarks, setPassMarks] = useState(10);
  const [instructions, setInstructions] = useState(
    'Read each question carefully. All objective questions carry full marks as indicated with no negative marking. Stay on the examination tab during the assessment.'
  );

  // Exam monitoring settings
  const [warningLimit, setWarningLimit] = useState(3);
  const [autoSubmitOnViolation, setAutoSubmitOnViolation] = useState(true);

  // Syllabus inputs
  const [syllabusFileName, setSyllabusFileName] = useState<string>('');
  const [syllabusUploadNote, setSyllabusUploadNote] = useState<string>('');
  const [syllabusText, setSyllabusText] = useState('');
  const [topics, setTopics] = useState<SyllabusTopic[]>([]);
  const [unitLabel, setUnitLabel] = useState('Unit I');
  const [topicTitle, setTopicTitle] = useState('');
  const [topicDesc, setTopicDesc] = useState('');

  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSyllabusFileName(file.name);

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (['txt', 'md', 'csv', 'json'].includes(ext)) {
      const reader = new FileReader();
      reader.onload = () => {
        const content = typeof reader.result === 'string' ? reader.result : '';
        setSyllabusText((prev) =>
          prev.trim() ? `${prev.trim()}\n\n${content.trim()}` : content.trim()
        );
        setSyllabusUploadNote(
          `Loaded text content from "${file.name}" into the syllabus editor.`
        );
      };
      reader.readAsText(file);
    } else {
      setSyllabusUploadNote(
        `Attached "${file.name}". Binary document parsing requires a backend API; please also paste key syllabus text below or add topics manually for draft generation.`
      );
    }
  };

  const handleAddTopic = () => {
    if (!topicTitle.trim()) return;
    const newTopic: SyllabusTopic = {
      id: generateId('TOP'),
      unit: unitLabel.trim() || 'Unit I',
      title: topicTitle.trim(),
      description: topicDesc.trim() || undefined,
    };
    setTopics((prev) => [...prev, newTopic]);
    setTopicTitle('');
    setTopicDesc('');
  };

  const handleRemoveTopic = (id: string) => {
    setTopics((prev) => prev.filter((t) => t.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subject.trim()) {
      setError('Examination title and subject are required.');
      return;
    }
    if (durationMinutes < 1 || totalMarks < 1) {
      setError('Duration and total marks must be positive values.');
      return;
    }
    if (passMarks < 1 || passMarks > totalMarks) {
      setError('Passing marks must be between 1 and total marks.');
      return;
    }
    if (warningLimit < 1 || warningLimit > 20) {
      setError('Warning limit must be between 1 and 20.');
      return;
    }

    setError('');
    const newExam: ExamRecord = {
      id: generateId('EX'),
      title: title.trim(),
      code: code.trim() || generateId('EXAM'),
      subject: subject.trim(),
      department,
      year,
      semester,
      durationMinutes,
      totalMarks,
      passMarks,
      scheduledDate,
      scheduledTime: scheduledTime.trim() || '10:00 AM',
      status: 'Draft',
      description:
        topics.length > 0
          ? topics.map((t) => t.title).join(', ')
          : syllabusText.trim().slice(0, 140) ||
            `${subject.trim()} examination for ${year} (${semester}).`,
      instructions: instructions.trim(),
      syllabusText: syllabusText.trim(),
      syllabusFileName: syllabusFileName || undefined,
      syllabusTopics: topics,
      monitoring: {
        warningLimit,
        autoSubmitOnViolation,
      },
    };

    onContinueToQuestions(newExam);
  };

  const wordCount = syllabusText.trim()
    ? syllabusText.trim().split(/\s+/).length
    : 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* Top Step Header */}
      <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-200 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Exam Management</span>
          </button>
          <h2 className="text-xl sm:text-2xl font-bold font-display text-white">
            Create New Examination
          </h2>
          <p className="text-sm text-sky-100/80">
            Step 1 of 2: Configure examination details, monitoring rules, and
            syllabus, then continue to Question Creation.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-semibold">
            1. Exam Details
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-sky-200/70" />
          <span className="px-3 py-1.5 rounded-lg bg-white/10 text-sky-100/80">
            2. Questions
          </span>
        </div>
      </div>

      {/* Section 1: Core Examination Details */}
      <section className="bg-white rounded-xl border border-[#E2E8F2] p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#EEF2F7] pb-3">
          <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
            Examination Details
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Define academic metadata, timing, and marking thresholds
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label
              htmlFor="ce-title"
              className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
            >
              Examination Title <span className="text-red-500">*</span>
            </label>
            <input
              id="ce-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Database Systems — Internal Assessment III"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <div>
            <label
              htmlFor="ce-code"
              className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
            >
              Exam Code
            </label>
            <input
              id="ce-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label
              htmlFor="ce-subject"
              className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
            >
              Subject <span className="text-red-500">*</span>
            </label>
            <input
              id="ce-subject"
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Database Systems"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label
              htmlFor="ce-dept"
              className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
            >
              Department
            </label>
            <select
              id="ce-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="ce-year"
              className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
            >
              Year
            </label>
            <select
              id="ce-year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="ce-sem"
              className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
            >
              Semester
            </label>
            <select
              id="ce-sem"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
            >
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div className="col-span-2 sm:col-span-1">
            <label
              htmlFor="ce-date"
              className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
            >
              Exam Date
            </label>
            <input
              id="ce-date"
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label
              htmlFor="ce-time"
              className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
            >
              Start Time
            </label>
            <input
              id="ce-time"
              type="text"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              placeholder="10:00 AM"
              className="w-full px-3 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label
              htmlFor="ce-duration"
              className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
            >
              Duration (mins)
            </label>
            <input
              id="ce-duration"
              type="number"
              min={1}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value) || 0)}
              className="w-full px-3 py-2.5 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label
              htmlFor="ce-total"
              className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
            >
              Total Marks
            </label>
            <input
              id="ce-total"
              type="number"
              min={1}
              value={totalMarks}
              onChange={(e) => setTotalMarks(Number(e.target.value) || 0)}
              className="w-full px-3 py-2.5 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label
              htmlFor="ce-pass"
              className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
            >
              Passing Marks
            </label>
            <input
              id="ce-pass"
              type="number"
              min={1}
              value={passMarks}
              onChange={(e) => setPassMarks(Number(e.target.value) || 0)}
              className="w-full px-3 py-2.5 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="ce-instructions"
            className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
          >
            Exam Instructions
          </label>
          <textarea
            id="ce-instructions"
            rows={3}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Guidelines displayed to students before starting the examination..."
            className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </section>

      {/* Section 2: Monitoring Policy */}
      <section className="bg-white rounded-xl border border-[#E2E8F2] p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3 border-b border-[#EEF2F7] pb-3">
          <span className="w-9 h-9 rounded-lg bg-[#E8F1FC] text-[#1D4ED8] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-4.5 h-4.5" />
          </span>
          <div>
            <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
              Tab-Switch Monitoring Settings
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Privacy-conscious browser focus detection (no camera, mic, or
              screenshots)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <label
              htmlFor="ce-warning-limit"
              className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
            >
              Warning Limit
            </label>
            <input
              id="ce-warning-limit"
              type="number"
              min={1}
              max={20}
              value={warningLimit}
              onChange={(e) =>
                setWarningLimit(Math.max(1, Number(e.target.value) || 1))
              }
              className="w-full max-w-[180px] px-3.5 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
            <p className="text-xs text-slate-500 mt-1">
              Number of tab/window switches allowed before policy triggers
            </p>
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8FAFD] border border-[#E2E8F2] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoSubmitOnViolation}
              onChange={(e) => setAutoSubmitOnViolation(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#2563EB]"
            />
            <div>
              <p className="text-sm font-medium text-[#0B1F3A]">
                Auto-submit on repeated violations
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatically submit the attempt when warnings reach{' '}
                {warningLimit}. If disabled, alerts are logged for review only.
              </p>
            </div>
          </label>
        </div>
      </section>

      {/* Section 3: Syllabus Input */}
      <section className="bg-white rounded-xl border border-[#E2E8F2] p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-3 border-b border-[#EEF2F7] pb-3">
          <span className="w-9 h-9 rounded-lg bg-[#E8F1FC] text-[#1D4ED8] flex items-center justify-center shrink-0">
            <BookOpen className="w-4.5 h-4.5" />
          </span>
          <div>
            <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
              Syllabus &amp; Topics
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload a syllabus document, paste syllabus text, or add units
              manually to power AI-assisted question drafts
            </p>
          </div>
        </div>

        {/* Upload Document */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-dashed border-[#93B9EC] bg-[#F8FAFD]">
          <div className="flex items-start gap-3 min-w-0">
            <FileText className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#0B1F3A]">
                {syllabusFileName
                  ? `Uploaded: ${syllabusFileName}`
                  : 'Upload syllabus document'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Supports .txt / .md / .csv / .json directly in browser; .pdf /
                .docx attached as reference metadata.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.csv,.json,.pdf,.doc,.docx"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0B1F3A] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#E8F1FC] hover:border-[#2563EB] transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Choose File</span>
            </button>
          </div>
        </div>

        {syllabusUploadNote ? (
          <p className="text-xs text-[#1D4ED8] bg-[#E8F1FC] border border-[#C7DCF8] rounded-lg px-3.5 py-2">
            {syllabusUploadNote}
          </p>
        ) : null}

        {/* Paste Syllabus Text */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="ce-syllabus-text"
              className="text-sm font-medium text-[#0B1F3A]"
            >
              Paste Syllabus Text
            </label>
            <span className="text-xs text-slate-500 tabular-nums">
              {wordCount} words
            </span>
          </div>
          <textarea
            id="ce-syllabus-text"
            rows={4}
            value={syllabusText}
            onChange={(e) => setSyllabusText(e.target.value)}
            placeholder="Example: Unit I - ER Modeling, Relational Algebra, Keys. Unit II - Normalization (1NF, 2NF, 3NF, BCNF), Functional Dependencies, Decomposition. Unit III - ACID Properties, Two-Phase Locking, WAL Recovery."
            className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        {/* Manual Topics */}
        <div className="space-y-3">
          <p className="text-sm font-medium text-[#0B1F3A]">
            Add Syllabus Topics Manually
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={unitLabel}
              onChange={(e) => setUnitLabel(e.target.value)}
              placeholder="Unit I"
              aria-label="Unit label"
              className="sm:col-span-2 px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
            <input
              type="text"
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder="Topic title (e.g. Functional Dependencies & BCNF)"
              aria-label="Topic title"
              className="sm:col-span-5 px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
            <input
              type="text"
              value={topicDesc}
              onChange={(e) => setTopicDesc(e.target.value)}
              placeholder="Optional brief notes"
              aria-label="Topic notes"
              className="sm:col-span-3 px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
            <button
              type="button"
              onClick={handleAddTopic}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Topic</span>
            </button>
          </div>

          {topics.length > 0 ? (
            <div className="divide-y divide-[#EEF2F7] border border-[#E2E8F2] rounded-xl overflow-hidden">
              {topics.map((topic) => (
                <div
                  key={topic.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 bg-[#F8FAFD]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono font-semibold text-[#1D4ED8] bg-[#E8F1FC] px-2 py-0.5 rounded">
                        {topic.unit}
                      </span>
                      <span className="text-sm font-medium text-[#0B1F3A]">
                        {topic.title}
                      </span>
                    </div>
                    {topic.description ? (
                      <p className="text-xs text-slate-500 mt-0.5">
                        {topic.description}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveTopic(topic.id)}
                    aria-label={`Remove ${topic.title}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-md cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      {error ? (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {error}
        </p>
      ) : null}

      {/* Form Actions Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-[#E2E8F2] rounded-lg hover:bg-slate-50 cursor-pointer"
        >
          Cancel
        </button>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg transition-colors cursor-pointer shadow-sm"
        >
          <span>Continue to Question Creation</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
}
