import { useMemo, useState } from 'react';
import { Award, Search } from 'lucide-react';
import { ExamResultRecord } from '../../types/exam';
import { StatusBadge } from '../../components/common/StatusBadge';

interface ExamHistoryProps {
  results: ExamResultRecord[];
  onViewResult: (resultId: string) => void;
}

export function ExamHistory({ results, onViewResult }: ExamHistoryProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Passed' | 'Failed'>(
    'All'
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return results.filter((r) => {
      const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
      const matchesSearch =
        !q ||
        r.examTitle.toLowerCase().includes(q) ||
        r.examCode.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [results, search, statusFilter]);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-[#E2E8F2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search past examinations..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F1F5FA] rounded-lg border border-[#E2E8F2] w-fit">
          {(['All', 'Passed', 'Failed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-white text-[#0B1F3A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white rounded-xl border border-[#E2E8F2] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-[#F8FAFD] border-b border-[#E2E8F2] text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Examination</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Exam Date</th>
                <th className="py-3 px-4 text-right">Marks Obtained</th>
                <th className="py-3 px-4 text-right">Percentage</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center text-sm text-slate-500"
                  >
                    No examination history records match your filter.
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
                        {item.examTitle}
                      </p>
                      <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                        {item.examCode}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {item.subject}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap tabular-nums">
                      {item.submittedAt}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-medium text-[#0B1F3A] tabular-nums">
                      {item.marksObtained} / {item.totalMarks}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {item.percentage}%
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => onViewResult(item.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#0B1F3A] cursor-pointer whitespace-nowrap"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>View Report</span>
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
