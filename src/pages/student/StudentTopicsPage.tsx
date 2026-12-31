import { useMemo, useState } from 'react';
import { BookOpen, Lock, Search, Sparkles, Tags, Target } from 'lucide-react';
import {
  ExamResultRecord,
  SubjectSyllabusRecord,
  TopicRecord,
  UserSession,
} from '../../types/exam';

interface StudentTopicsPageProps {
  session: UserSession;
  syllabi: SubjectSyllabusRecord[];
  topics: TopicRecord[];
  results: ExamResultRecord[];
  initialSyllabusFilter?: string;
}

export function StudentTopicsPage({
  session,
  syllabi,
  topics,
  results,
  initialSyllabusFilter = 'All',
}: StudentTopicsPageProps) {
  const [search, setSearch] = useState('');
  const [syllabusFilter, setSyllabusFilter] = useState(initialSyllabusFilter);

  const studentYear = session.year ?? 'II Year';

  // Only published syllabi for the student's dept & year
  const assignedSyllabi = useMemo(
    () =>
      syllabi.filter(
        (s) =>
          s.status === 'Published' &&
          s.department === session.department &&
          s.year === studentYear
      ),
    [syllabi, session.department, studentYear]
  );

  const assignedSyllabusIds = useMemo(
    () => new Set(assignedSyllabi.map((s) => s.id)),
    [assignedSyllabi]
  );

  // Compute student accuracy per topic from submitted results
  const topicAccuracy = useMemo(() => {
    const map = new Map<string, { earned: number; max: number }>();
    results.forEach((res) => {
      res.answers.forEach((ans) => {
        const key = ans.topic.trim().toLowerCase();
        const prev = map.get(key) ?? { earned: 0, max: 0 };
        prev.earned += ans.marksAwarded;
        prev.max += ans.maxMarks;
        map.set(key, prev);
      });
    });
    return map;
  }, [results]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return topics.filter((t) => {
      const assigned = assignedSyllabusIds.has(t.syllabusId);
      const matchesSyl =
        syllabusFilter === 'All' || t.syllabusId === syllabusFilter;
      const matchesSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.subtopics.some((st) => st.toLowerCase().includes(q));
      return assigned && matchesSyl && matchesSearch;
    });
  }, [topics, assignedSyllabusIds, syllabusFilter, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, TopicRecord[]>();
    filtered.forEach((t) => {
      const key = `${t.subject} — ${t.unit}`;
      const list = map.get(key) ?? [];
      list.push(t);
      map.set(key, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="space-y-5">
      <div className="bg-[#0B1F3A] text-white rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-200">
            <Lock className="w-3.5 h-3.5" />
            Read-only · {studentYear} · {session.department}
          </span>
          <h2 className="text-xl sm:text-2xl font-bold font-display text-white">
            Subject Topics &amp; Units
          </h2>
          <p className="text-sm text-sky-100/80">
            Browse units, topic descriptions, subtopics, and your strengths from
            completed attempts.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 border border-white/15 text-sm font-semibold tabular-nums self-start sm:self-center">
          <Tags className="w-4 h-4 text-sky-300" />
          {filtered.length} Topics
        </span>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#E2E8F2] p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search topics or subtopics..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB]"
          />
        </div>

        <select
          value={syllabusFilter}
          onChange={(e) => setSyllabusFilter(e.target.value)}
          aria-label="Filter by subject"
          className="px-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
        >
          <option value="All">All Assigned Subjects</option>
          {assignedSyllabi.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} — {s.name}
            </option>
          ))}
        </select>
      </div>

      {grouped.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-12 text-center space-y-2">
          <Tags className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-[#0B1F3A]">
            No topics available
          </p>
          <p className="text-xs text-slate-500">
            Try changing your subject filter or search text.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map(([groupLabel, items]) => (
            <section
              key={groupLabel}
              className="bg-white rounded-xl border border-[#E2E8F2] overflow-hidden"
            >
              <div className="px-5 py-3.5 bg-[#F8FAFD] border-b border-[#E2E8F2] flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold font-display text-[#0B1F3A]">
                  <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
                  {groupLabel}
                </span>
                <span className="text-xs text-slate-500 tabular-nums">
                  {items.length} {items.length === 1 ? 'topic' : 'topics'}
                </span>
              </div>

              <div className="divide-y divide-[#EEF2F7]">
                {items.map((topic) => {
                  const acc = topicAccuracy.get(
                    topic.title.trim().toLowerCase()
                  );
                  const pct =
                    acc && acc.max > 0
                      ? Math.round((acc.earned / acc.max) * 100)
                      : null;

                  return (
                    <div key={topic.id} className="p-5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#0B1F3A]">
                          {topic.title}
                        </h3>
                        {pct !== null ? (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold rounded-md tabular-nums ${
                              pct >= 75
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {pct >= 75 ? (
                              <Sparkles className="w-3 h-3" />
                            ) : (
                              <Target className="w-3 h-3" />
                            )}
                            {pct >= 75 ? `Strong · ${pct}%` : `Focus · ${pct}%`}
                          </span>
                        ) : null}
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
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
