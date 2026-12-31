import { useMemo, useState } from 'react';
import { BookOpen, Eye, FileText, Lock, Search, Tags } from 'lucide-react';
import {
  SubjectSyllabusRecord,
  TopicRecord,
  UserSession,
} from '../../types/exam';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';

interface StudentSyllabusPageProps {
  session: UserSession;
  syllabi: SubjectSyllabusRecord[];
  topics: TopicRecord[];
  onOpenTopics: (syllabusId: string) => void;
}

export function StudentSyllabusPage({
  session,
  syllabi,
  topics,
  onOpenTopics,
}: StudentSyllabusPageProps) {
  const [search, setSearch] = useState('');
  const [viewing, setViewing] = useState<SubjectSyllabusRecord | null>(null);

  const studentYear = session.year ?? 'II Year';

  // Students only see Published syllabi assigned to their department & year
  const assignedSyllabi = useMemo(() => {
    const q = search.trim().toLowerCase();
    return syllabi.filter((item) => {
      const isPublished = item.status === 'Published';
      const matchesDept = item.department === session.department;
      const matchesYear = item.year === studentYear;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        (item.description ?? '').toLowerCase().includes(q) ||
        item.syllabusText.toLowerCase().includes(q);
      return isPublished && matchesDept && matchesYear && matchesSearch;
    });
  }, [syllabi, session.department, studentYear, search]);

  const getTopicCount = (syllabusId: string) =>
    topics.filter((t) => t.syllabusId === syllabusId).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#0B1F3A] text-white rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-200">
            <Lock className="w-3.5 h-3.5" />
            Read-only · {studentYear} · {session.department}
          </span>
          <h2 className="text-xl sm:text-2xl font-bold font-display text-white">
            Assigned Course Syllabus
          </h2>
          <p className="text-sm text-sky-100/80">
            View official published syllabus entries updated by your faculty.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 border border-white/15 text-sm font-semibold tabular-nums self-start sm:self-center">
          <BookOpen className="w-4 h-4 text-sky-300" />
          {assignedSyllabi.length} Subjects
        </span>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subjects, codes, or syllabus units..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB]"
          />
        </div>
      </div>

      {/* Cards */}
      {assignedSyllabi.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-12 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-[#0B1F3A]">
            No published syllabus assigned yet
          </p>
          <p className="text-xs text-slate-500">
            Faculty-published syllabi for {studentYear} will appear here
            automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {assignedSyllabi.map((item) => {
            const tCount = getTopicCount(item.id);
            return (
              <article
                key={item.id}
                className="bg-white rounded-xl border border-[#E2E8F2] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono font-medium text-[#1D4ED8]">
                        {item.code} · {item.course ?? 'B.Tech AI & DS'}
                      </p>
                      <h3 className="mt-1 text-base font-semibold font-display text-[#0B1F3A]">
                        {item.name}
                      </h3>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>

                  {item.description ? (
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span>{item.semester}</span>
                    <span>·</span>
                    <span className="font-medium text-[#0B1F3A] tabular-nums">
                      {tCount} {tCount === 1 ? 'topic' : 'topics'}
                    </span>
                    <span>·</span>
                    <span className="tabular-nums">Updated {item.updatedAt}</span>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-[#EEF2F7] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenTopics(item.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] cursor-pointer"
                  >
                    <Tags className="w-3.5 h-3.5" />
                    <span>Explore Topics</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewing(item)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Read Syllabus</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Read-only View Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.code} — ${viewing.name}` : ''}
        description={
          viewing
            ? `${viewing.course ?? 'B.Tech AI & DS'} · ${viewing.year} · ${viewing.semester}`
            : undefined
        }
        size="lg"
      >
        {viewing ? (
          <div className="space-y-4">
            {viewing.syllabusFileName ? (
              <p className="inline-flex items-center gap-2 text-xs font-medium text-[#1D4ED8] bg-[#E8F1FC] border border-[#C7DCF8] rounded-lg px-3 py-2">
                <FileText className="w-4 h-4 shrink-0" />
                <span>Reference document: {viewing.syllabusFileName}</span>
              </p>
            ) : null}

            <pre className="whitespace-pre-wrap font-sans text-sm text-[#0B1F3A] bg-[#F8FAFD] border border-[#E2E8F2] rounded-xl p-4 leading-relaxed">
              {viewing.syllabusText}
            </pre>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#EEF2F7]">
              <button
                type="button"
                onClick={() => {
                  const id = viewing.id;
                  setViewing(null);
                  onOpenTopics(id);
                }}
                className="px-4 py-2 text-sm font-medium text-[#1D4ED8] bg-[#E8F1FC] hover:bg-[#D4E6FA] rounded-lg cursor-pointer"
              >
                View Topics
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
    </div>
  );
}
