import { useMemo, useState } from 'react';
import {
  Award,
  Download,
  Search,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { ExamResultRecord } from '../../types/exam';
import { exportResultsToCsv } from '../../services/exportService';
import { StatusBadge } from '../../components/common/StatusBadge';

interface AdminResultsPageProps {
  results: ExamResultRecord[];
  onViewResult: (resultId: string) => void;
  onExported?: (count: number) => void;
}

export function AdminResultsPage({
  results,
  onViewResult,
  onExported,
}: AdminResultsPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Passed' | 'Failed'>(
    'All'
  );
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'date' | 'score-desc' | 'score-asc'>(
    'date'
  );

  const subjects = useMemo(
    () => ['All', ...Array.from(new Set(results.map((r) => r.subject)))],
    [results]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = results.filter((r) => {
      const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
      const matchesSubject =
        subjectFilter === 'All' || r.subject === subjectFilter;
      const matchesSearch =
        !q ||
        r.examTitle.toLowerCase().includes(q) ||
        r.examCode.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.studentId.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q);
      return matchesStatus && matchesSubject && matchesSearch;
    });

    if (sortBy === 'score-desc') {
      return [...list].sort((a, b) => b.percentage - a.percentage);
    }
    if (sortBy === 'score-asc') {
      return [...list].sort((a, b) => a.percentage - b.percentage);
    }
    return list;
  }, [results, search, statusFilter, subjectFilter, sortBy]);

  const stats = useMemo(() => {
    const count = results.length;
    if (count === 0) {
      return { avg: 0, passRate: 0, flagged: 0 };
    }
    const avg = Math.round(
      results.reduce((s, r) => s + r.percentage, 0) / count
    );
    const passed = results.filter((r) => r.status === 'Passed').length;
    const flagged = results.filter((r) => (r.violationCount ?? 0) > 0).length;
    return {
      avg,
      passRate: Math.round((passed / count) * 100),
      flagged,
    };
  }, [results]);

  const handleExportCsv = () => {
    exportResultsToCsv(filtered);
    onExported?.(filtered.length);
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
          <p className="text-xs font-medium text-slate-500">
            Total Submissions
          </p>
          <p className="mt-1.5 text-2xl font-bold font-display text-[#0B1F3A] tabular-nums">
            {results.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Average Score</p>
            <TrendingUp className="w-4 h-4 text-[#1D4ED8]" />
          </div>
          <p className="mt-1.5 text-2xl font-bold font-display text-[#1D4ED8] tabular-nums">
            {stats.avg}%
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
          <p className="text-xs font-medium text-slate-500">Pass Rate</p>
          <p className="mt-1.5 text-2xl font-bold font-display text-emerald-700 tabular-nums">
            {stats.passRate}%
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">
              Flagged Attempts
            </p>
            <ShieldAlert className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold font-display text-amber-700 tabular-nums">
            {stats.flagged}
          </p>
        </div>
      </div>

      {/* Filters & Export Toolbar */}
      <div className="bg-white rounded-xl border border-[#E2E8F2] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, exam, code..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB]"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by subject"
            className="px-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            {subjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj === 'All' ? 'All Subjects' : subj}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'All' | 'Passed' | 'Failed')
            }
            aria-label="Filter by status"
            className="px-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            <option value="All">All Results</option>
            <option value="Passed">Passed</option>
            <option value="Failed">Failed</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'date' | 'score-desc' | 'score-asc')
            }
            aria-label="Sort results"
            className="px-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            <option value="date">Sort: Latest</option>
            <option value="score-desc">Sort: Highest Score</option>
            <option value="score-asc">Sort: Lowest Score</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B1F3A] hover:bg-[#1A4070] disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Results Table */}
      <div className="bg-white rounded-xl border border-[#E2E8F2] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-[#F8FAFD] border-b border-[#E2E8F2] text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Student</th>
                <th className="py-3 px-4">Examination</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Submitted</th>
                <th className="py-3 px-4 text-right">Marks</th>
                <th className="py-3 px-4 text-right">%</th>
                <th className="py-3 px-4 text-center">Alerts</th>
                <th className="py-3 px-4">Evaluation</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="py-12 text-center text-sm text-slate-500"
                  >
                    No examination results match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-[#F8FAFD] transition-colors"
                  >
                    <td className="py-3.5 px-6">
                      <p className="font-medium text-[#0B1F3A]">
                        {item.studentName}
                      </p>
                      <p className="text-xs font-mono text-slate-500">
                        {item.studentId}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#0B1F3A]">
                        {item.examTitle}
                      </p>
                      <p className="text-xs font-mono text-slate-500">
                        {item.examCode}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {item.subject}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {item.submittedAt}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-medium text-[#0B1F3A] tabular-nums whitespace-nowrap">
                      {item.marksObtained} / {item.totalMarks}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#1D4ED8] tabular-nums">
                      {item.percentage}%
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono text-xs tabular-nums">
                      {(item.violationCount ?? 0) > 0 ? (
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold">
                          {item.violationCount}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge
                        status={
                          item.evaluationStatus === 'Pending Evaluation' ||
                          item.answers.some((a) => a.pendingManualReview)
                            ? 'Pending Evaluation'
                            : 'Published'
                        }
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      {item.evaluationStatus === 'Pending Evaluation' ||
                      item.answers.some((a) => a.pendingManualReview) ? (
                        <span className="text-xs text-slate-500">
                          Awaiting grade
                        </span>
                      ) : (
                        <StatusBadge status={item.status} />
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => onViewResult(item.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] cursor-pointer whitespace-nowrap"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>
                          {item.evaluationStatus === 'Pending Evaluation' ||
                          item.answers.some((a) => a.pendingManualReview)
                            ? 'Evaluate'
                            : 'View Report'}
                        </span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
