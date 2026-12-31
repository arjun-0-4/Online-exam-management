import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Clock,
  Minus,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ExamResultRecord, UserSession } from '../../types/exam';
import { StatusBadge } from '../../components/common/StatusBadge';

interface PerformanceAnalyticsPageProps {
  session: UserSession;
  results: ExamResultRecord[];
  onViewResult: (resultId: string) => void;
}

function parseTimestamp(dateStr: string): number {
  const parsed = Date.parse(dateStr);
  if (!Number.isNaN(parsed)) return parsed;
  const dateOnly = dateStr.split(' ')[0];
  const fallback = Date.parse(dateOnly);
  return Number.isNaN(fallback) ? 0 : fallback;
}

function formatShortDate(dateStr: string): string {
  const ts = parseTimestamp(dateStr);
  if (!ts) return dateStr.slice(0, 10);
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function isResultEvaluated(result: ExamResultRecord): boolean {
  if (result.evaluationStatus === 'Pending Evaluation') return false;
  if (result.answers.some((a) => a.pendingManualReview)) return false;
  return true;
}

export function PerformanceAnalyticsPage({
  session,
  results,
  onViewResult,
}: PerformanceAnalyticsPageProps) {
  // Chart filters
  const [chartSubject, setChartSubject] = useState('All');
  const [dateRange, setDateRange] = useState<'all' | '30' | '90'>('all');
  const [yMetric, setYMetric] = useState<'percentage' | 'marks'>('percentage');

  // History table controls
  const [historySearch, setHistorySearch] = useState('');
  const [historySubject, setHistorySubject] = useState('All');
  const [historySort, setHistorySort] = useState<
    'date-desc' | 'date-asc' | 'pct-desc' | 'pct-asc' | 'marks-desc'
  >('date-desc');

  const allSubjects = useMemo(
    () => ['All', ...Array.from(new Set(results.map((r) => r.subject)))],
    [results]
  );

  // Split evaluated/published vs pending evaluation
  const { evaluatedChrono, pendingCount } = useMemo(() => {
    const sorted = [...results].sort(
      (a, b) => parseTimestamp(a.submittedAt) - parseTimestamp(b.submittedAt)
    );
    const evaluated = sorted.filter(isResultEvaluated);
    return {
      evaluatedChrono: evaluated,
      pendingCount: sorted.length - evaluated.length,
    };
  }, [results]);

  // A. Overall Performance KPIs (ONLY evaluated/published results)
  const overall = useMemo(() => {
    const totalCompleted = results.length;
    const totalEvaluated = evaluatedChrono.length;
    if (totalEvaluated === 0) {
      return {
        totalCompleted,
        totalEvaluated,
        avgMarks: 0,
        avgMax: 0,
        highestMarks: 0,
        highestMax: 0,
        overallPct: 0,
        trendDelta: null as number | null,
        trendLabel: 'No data',
      };
    }

    const totalObtained = evaluatedChrono.reduce(
      (s, r) => s + r.marksObtained,
      0
    );
    const totalMax = evaluatedChrono.reduce((s, r) => s + r.totalMarks, 0);
    const best = evaluatedChrono.reduce((b, r) =>
      r.percentage > b.percentage ? r : b
    );
    const latest = evaluatedChrono[totalEvaluated - 1];
    const prev =
      totalEvaluated >= 2 ? evaluatedChrono[totalEvaluated - 2] : null;
    const trendDelta = prev ? latest.percentage - prev.percentage : null;

    return {
      totalCompleted,
      totalEvaluated,
      avgMarks: Math.round((totalObtained / totalEvaluated) * 10) / 10,
      avgMax: Math.round((totalMax / totalEvaluated) * 10) / 10,
      highestMarks: best.marksObtained,
      highestMax: best.totalMarks,
      overallPct: totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : 0,
      trendDelta,
      trendLabel:
        trendDelta === null
          ? 'Need 2+ exams'
          : trendDelta > 0
          ? 'Improving'
          : trendDelta < 0
          ? 'Declining'
          : 'Steady',
    };
  }, [results.length, evaluatedChrono]);

  // B. Filtered Exam-wise Progress Line Chart data
  const progressData = useMemo(() => {
    const now = Date.now();
    return evaluatedChrono
      .filter((r) => {
        if (chartSubject !== 'All' && r.subject !== chartSubject) return false;
        if (dateRange !== 'all') {
          const ts = parseTimestamp(r.submittedAt);
          const days = Number(dateRange);
          if (ts > 0 && now - ts > days * 24 * 60 * 60 * 1000) return false;
        }
        return true;
      })
      .map((r) => ({
        id: r.id,
        label: formatShortDate(r.submittedAt),
        examTitle: r.examTitle.replace(/\s*\(Completed\)\s*$/i, ''),
        code: r.examCode,
        subject: r.subject,
        fullDate: r.submittedAt,
        percentage: r.percentage,
        marks: r.marksObtained,
        totalMarks: r.totalMarks,
      }));
  }, [evaluatedChrono, chartSubject, dateRange]);

  const progressDelta =
    progressData.length >= 2
      ? progressData[progressData.length - 1].percentage -
        progressData[0].percentage
      : null;

  // C. Subject-wise Performance + subject trends (ONLY evaluated results)
  const subjectStats = useMemo(() => {
    const map = new Map<string, ExamResultRecord[]>();
    evaluatedChrono.forEach((r) => {
      const list = map.get(r.subject) ?? [];
      list.push(r);
      map.set(r.subject, list);
    });

    return Array.from(map.entries())
      .map(([subject, items]) => {
        const count = items.length;
        const avgPct = Math.round(
          items.reduce((s, r) => s + r.percentage, 0) / count
        );
        const highest = items.reduce((best, r) =>
          r.percentage > best.percentage ? r : best
        );
        const trend =
          count >= 2
            ? items[count - 1].percentage - items[0].percentage
            : null;
        return {
          subject,
          avgPct,
          exams: count,
          highestPct: highest.percentage,
          highestMarks: `${highest.marksObtained}/${highest.totalMarks}`,
          trend,
        };
      })
      .sort((a, b) => b.avgPct - a.avgPct);
  }, [evaluatedChrono]);

  // D. Topic-wise Performance (ONLY evaluated answer items)
  const topicStats = useMemo(() => {
    const map = new Map<
      string,
      { attempted: number; earned: number; maxMarks: number }
    >();
    evaluatedChrono.forEach((res) => {
      res.answers.forEach((ans) => {
        if (ans.pendingManualReview) return;
        const key = ans.topic.trim();
        if (!key) return;
        const prev = map.get(key) ?? { attempted: 0, earned: 0, maxMarks: 0 };
        prev.attempted += 1;
        prev.earned += ans.marksAwarded;
        prev.maxMarks += ans.maxMarks;
        map.set(key, prev);
      });
    });

    return Array.from(map.entries())
      .map(([topic, data]) => ({
        topic,
        attempted: data.attempted,
        earned: data.earned,
        maxMarks: data.maxMarks,
        accuracy:
          data.maxMarks > 0
            ? Math.round((data.earned / data.maxMarks) * 100)
            : 0,
      }))
      .sort((a, b) => b.accuracy - a.accuracy);
  }, [evaluatedChrono]);

  // E. Strengths & Areas to Improve
  const strongTopics = useMemo(
    () => topicStats.filter((t) => t.accuracy >= 80),
    [topicStats]
  );
  const weakTopics = useMemo(
    () => topicStats.filter((t) => t.accuracy < 80),
    [topicStats]
  );
  const trendingSubjects = useMemo(
    () => subjectStats.filter((s) => s.trend !== null && s.trend !== 0),
    [subjectStats]
  );

  // F. Detailed Exam History Table
  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    const list = results.filter((r) => {
      const subjOk = historySubject === 'All' || r.subject === historySubject;
      const queryOk =
        !q ||
        r.examTitle.toLowerCase().includes(q) ||
        r.examCode.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q);
      return subjOk && queryOk;
    });

    return [...list].sort((a, b) => {
      if (historySort === 'date-asc')
        return parseTimestamp(a.submittedAt) - parseTimestamp(b.submittedAt);
      if (historySort === 'pct-desc') return b.percentage - a.percentage;
      if (historySort === 'pct-asc') return a.percentage - b.percentage;
      if (historySort === 'marks-desc')
        return b.marksObtained - a.marksObtained;
      return parseTimestamp(b.submittedAt) - parseTimestamp(a.submittedAt);
    });
  }, [results, historySearch, historySubject, historySort]);

  return (
    <div className="space-y-6">
      {/* Compact Header */}
      <section className="bg-[#0B1F3A] text-white rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-200">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Academic Performance Analysis · {session.id}</span>
          </span>
          <h2 className="text-2xl font-bold font-display text-white">
            Performance Analytics
          </h2>
          <p className="text-sm text-sky-100/80 max-w-2xl">
            Detailed evaluation metrics computed strictly from published and
            fully evaluated examination results.
          </p>
        </div>

        {pendingCount > 0 ? (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-500/20 border border-amber-300/40 text-amber-100 text-xs font-medium shrink-0 self-start lg:self-center">
            <Clock className="w-4 h-4 shrink-0" />
            <span>
              {pendingCount} pending{' '}
              {pendingCount === 1 ? 'evaluation' : 'evaluations'} excluded from
              averages
            </span>
          </div>
        ) : null}
      </section>

      {/* A. Overall Performance KPI Strip */}
      <section aria-labelledby="overall-perf-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id="overall-perf-heading"
            className="text-base font-semibold font-display text-[#0B1F3A]"
          >
            Overall Performance
          </h3>
          <span className="text-xs text-slate-500">
            Based on {overall.totalEvaluated} evaluated of{' '}
            {overall.totalCompleted} completed exam(s)
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
          <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
            <p className="text-xs text-slate-500">Completed Exams</p>
            <p className="mt-1.5 text-2xl font-bold font-display text-[#0B1F3A] tabular-nums">
              {overall.totalCompleted}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
            <p className="text-xs text-slate-500">Evaluated Exams</p>
            <p className="mt-1.5 text-2xl font-bold font-display text-[#1D4ED8] tabular-nums">
              {overall.totalEvaluated}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
            <p className="text-xs text-slate-500">Average Marks</p>
            <p className="mt-1.5 text-xl font-bold font-display text-[#0B1F3A] tabular-nums">
              {overall.totalEvaluated > 0
                ? `${overall.avgMarks} / ${overall.avgMax}`
                : '—'}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
            <div className="flex items-center justify-between gap-1">
              <p className="text-xs text-slate-500">Highest Marks</p>
              <Trophy className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            </div>
            <p className="mt-1.5 text-xl font-bold font-display text-emerald-700 tabular-nums">
              {overall.totalEvaluated > 0
                ? `${overall.highestMarks} / ${overall.highestMax}`
                : '—'}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
            <p className="text-xs text-slate-500">Overall %</p>
            <p className="mt-1.5 text-2xl font-bold font-display text-[#0B1F3A] tabular-nums">
              {overall.totalEvaluated > 0 ? `${overall.overallPct}%` : '—'}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-[#E2E8F2] p-4">
            <p className="text-xs text-slate-500">Trend</p>
            <div className="mt-1.5 flex items-center gap-1.5">
              {overall.trendDelta !== null ? (
                <>
                  {overall.trendDelta > 0 ? (
                    <ArrowUpRight className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : overall.trendDelta < 0 ? (
                    <ArrowDownRight className="w-4 h-4 text-red-600 shrink-0" />
                  ) : (
                    <Minus className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                  <span
                    className={`text-lg font-bold font-display tabular-nums ${
                      overall.trendDelta > 0
                        ? 'text-emerald-700'
                        : overall.trendDelta < 0
                        ? 'text-red-700'
                        : 'text-[#0B1F3A]'
                    }`}
                  >
                    {overall.trendDelta > 0 ? '+' : ''}
                    {overall.trendDelta}%
                  </span>
                </>
              ) : (
                <span className="text-sm font-semibold text-slate-500">
                  {overall.trendLabel}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* B. Exam-wise Progress Line Chart + Filters */}
      <section className="bg-white rounded-xl border border-[#E2E8F2] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
                Exam-wise Progress
              </h3>
              {progressDelta !== null ? (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-full tabular-nums ${
                    progressDelta > 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : progressDelta < 0
                      ? 'bg-red-50 text-red-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {progressDelta > 0 ? '+' : ''}
                  {progressDelta}% across range
                </span>
              ) : null}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare scores chronologically across evaluated examinations
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={chartSubject}
              onChange={(e) => setChartSubject(e.target.value)}
              aria-label="Filter progress chart by subject"
              className="px-3 py-1.5 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg"
            >
              {allSubjects.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'All Subjects' : s}
                </option>
              ))}
            </select>

            <select
              value={dateRange}
              onChange={(e) =>
                setDateRange(e.target.value as 'all' | '30' | '90')
              }
              aria-label="Filter progress chart by date range"
              className="px-3 py-1.5 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg"
            >
              <option value="all">All Time</option>
              <option value="90">Last 90 Days</option>
              <option value="30">Last 30 Days</option>
            </select>

            <div className="flex items-center p-0.5 bg-[#F1F5FA] border border-[#E2E8F2] rounded-lg">
              {(['percentage', 'marks'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setYMetric(m)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    yMetric === m
                      ? 'bg-white text-[#0B1F3A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {m === 'percentage' ? '%' : 'Marks'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {progressData.length === 0 ? (
          <div className="h-[240px] flex flex-col items-center justify-center text-center text-sm text-slate-500 gap-2">
            <TrendingUp className="w-8 h-8 text-slate-300" />
            <p>No evaluated exams match the selected subject or date range.</p>
          </div>
        ) : (
          <div className="w-full h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={progressData}
                margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F2"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F2' }}
                  tickLine={false}
                />
                <YAxis
                  domain={yMetric === 'percentage' ? [0, 100] : [0, 'auto']}
                  tickFormatter={(v) =>
                    yMetric === 'percentage' ? `${v}%` : String(v)
                  }
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1F3A',
                    border: 'none',
                    borderRadius: '10px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    padding: '10px 12px',
                  }}
                  labelStyle={{
                    color: '#BFDBFE',
                    fontWeight: 600,
                    marginBottom: '4px',
                  }}
                  formatter={(_value, _name, item) => [
                    yMetric === 'percentage'
                      ? `${item?.payload?.percentage}% (${item?.payload?.marks}/${item?.payload?.totalMarks})`
                      : `${item?.payload?.marks} / ${item?.payload?.totalMarks} (${item?.payload?.percentage}%)`,
                    item?.payload?.subject ?? 'Result',
                  ]}
                  labelFormatter={(_label, payload) => {
                    const p = payload?.[0]?.payload;
                    return p ? `${p.examTitle} · ${p.fullDate}` : String(_label);
                  }}
                />
                <Line
                  type="monotone"
                  dataKey={yMetric}
                  stroke="#1D4ED8"
                  strokeWidth={3}
                  dot={{
                    r: 5,
                    fill: '#FFFFFF',
                    stroke: '#1D4ED8',
                    strokeWidth: 2.5,
                  }}
                  activeDot={{
                    r: 7,
                    fill: '#0B1F3A',
                    stroke: '#38BDF8',
                    strokeWidth: 2,
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* C. Subject-wise Performance + Summary Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section className="xl:col-span-6 bg-white rounded-xl border border-[#E2E8F2] p-5 sm:p-6 flex flex-col">
          <div className="mb-4">
            <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
              Subject-wise Performance
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Average percentage across evaluated exams per subject
            </p>
          </div>
          {subjectStats.length === 0 ? (
            <div className="flex-1 min-h-[220px] flex items-center justify-center text-sm text-slate-500">
              No evaluated subject data available yet.
            </div>
          ) : (
            <div className="w-full h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={subjectStats}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="#E2E8F2"
                  />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F2' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="subject"
                    width={120}
                    tick={{ fontSize: 11, fill: '#0B1F3A' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: string) =>
                      v.length > 16 ? `${v.slice(0, 14)}…` : v
                    }
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5FA' }}
                    contentStyle={{
                      backgroundColor: '#0B1F3A',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                    formatter={(value) => [`${value}%`, 'Average']}
                  />
                  <Bar dataKey="avgPct" radius={[0, 6, 6, 0]} barSize={24}>
                    {subjectStats.map((entry) => (
                      <Cell
                        key={entry.subject}
                        fill={
                          entry.avgPct >= 85
                            ? '#1D4ED8'
                            : entry.avgPct >= 75
                            ? '#0284C7'
                            : '#0B1F3A'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="xl:col-span-6 bg-white rounded-xl border border-[#E2E8F2] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E2E8F2]">
            <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
              Subject Breakdown
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Completed count, average percentage, and highest score
            </p>
          </div>
          {subjectStats.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Complete an evaluated examination to populate subject summaries.
            </div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFD] border-b border-[#E2E8F2] text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-5">Subject</th>
                    <th className="py-2.5 px-3 text-right">Exams</th>
                    <th className="py-2.5 px-3 text-right">Average</th>
                    <th className="py-2.5 px-5 text-right">Highest</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F7] text-sm">
                  {subjectStats.map((s) => (
                    <tr key={s.subject} className="hover:bg-[#F8FAFD]">
                      <td className="py-3 px-5 font-medium text-[#0B1F3A]">
                        {s.subject}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-600 tabular-nums">
                        {s.exams}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-[#1D4ED8] tabular-nums">
                        {s.avgPct}%
                      </td>
                      <td className="py-3 px-5 text-right font-mono text-emerald-700 tabular-nums whitespace-nowrap">
                        {s.highestPct}% ({s.highestMarks})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* D. Topic-wise Performance */}
      <section className="bg-white rounded-xl border border-[#E2E8F2] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F2] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
              Topic-wise Performance
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Based strictly on evaluated question items from published results
            </p>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {topicStats.length} topic(s)
          </span>
        </div>

        {topicStats.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <Target className="w-7 h-7 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-[#0B1F3A]">
              No evaluated topic data available yet
            </p>
            <p className="text-xs text-slate-500">
              Topic accuracy appears once exams containing evaluated questions
              are published.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-[#F8FAFD] border-b border-[#E2E8F2] text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-6">Topic Name</th>
                  <th className="py-2.5 px-4 text-right">Questions</th>
                  <th className="py-2.5 px-4 text-right">Marks Obtained</th>
                  <th className="py-2.5 px-4 text-right">Max Marks</th>
                  <th className="py-2.5 px-6 w-48">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7] text-sm">
                {topicStats.map((t) => (
                  <tr key={t.topic} className="hover:bg-[#F8FAFD]">
                    <td className="py-3 px-6 font-medium text-[#0B1F3A]">
                      {t.topic}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums">
                      {t.attempted}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#0B1F3A] tabular-nums">
                      {t.earned}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-500 tabular-nums">
                      {t.maxMarks}
                    </td>
                    <td className="py-3 px-6">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-2 rounded-full bg-[#E2E8F2] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              t.accuracy >= 80
                                ? 'bg-emerald-600'
                                : t.accuracy >= 50
                                ? 'bg-[#1D4ED8]'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${Math.max(4, t.accuracy)}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono font-semibold text-[#0B1F3A] w-10 text-right tabular-nums">
                          {t.accuracy}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* E. Strengths and Areas to Improve */}
      <section
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
        aria-label="Strengths and areas to improve"
      >
        <div className="bg-white rounded-xl border border-[#E2E8F2] p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Sparkles className="w-4.5 h-4.5" />
            </span>
            <div>
              <h4 className="text-sm font-semibold font-display text-[#0B1F3A]">
                Stronger Topics
              </h4>
              <p className="text-[11px] text-slate-500">Accuracy ≥ 80%</p>
            </div>
          </div>
          {strongTopics.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {strongTopics.map((t) => (
                <span
                  key={t.topic}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 tabular-nums"
                >
                  <span>{t.topic}</span>
                  <strong className="font-mono">{t.accuracy}%</strong>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 leading-relaxed">
              No evaluated topics have reached the 80% mastery mark yet.
            </p>
          )}
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F2] p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Target className="w-4.5 h-4.5" />
            </span>
            <div>
              <h4 className="text-sm font-semibold font-display text-[#0B1F3A]">
                Needs More Practice
              </h4>
              <p className="text-[11px] text-slate-500">Accuracy &lt; 80%</p>
            </div>
          </div>
          {weakTopics.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {weakTopics.map((t) => (
                <span
                  key={t.topic}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900 tabular-nums"
                >
                  <span>{t.topic}</span>
                  <strong className="font-mono">{t.accuracy}%</strong>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 leading-relaxed">
              {topicStats.length === 0
                ? 'Insufficient evaluated data to highlight weak topics.'
                : 'All evaluated topics are currently at or above 80%.'}
            </p>
          )}
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F2] p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-[#E8F1FC] text-[#1D4ED8] flex items-center justify-center shrink-0">
              <TrendingUp className="w-4.5 h-4.5" />
            </span>
            <div>
              <h4 className="text-sm font-semibold font-display text-[#0B1F3A]">
                Subject Trend Insights
              </h4>
              <p className="text-[11px] text-slate-500">
                Requires 2+ evaluated exams
              </p>
            </div>
          </div>
          {trendingSubjects.length > 0 ? (
            <div className="space-y-1.5 text-xs">
              {trendingSubjects.map((s) => (
                <div
                  key={s.subject}
                  className="flex items-center justify-between gap-2 bg-[#F8FAFD] border border-[#E2E8F2] rounded-md px-2.5 py-1.5"
                >
                  <span className="font-medium text-[#0B1F3A] truncate">
                    {s.subject}
                  </span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      (s.trend ?? 0) > 0
                        ? 'text-emerald-700'
                        : 'text-red-700'
                    }`}
                  >
                    {(s.trend ?? 0) > 0 ? '+' : ''}
                    {s.trend}%
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 leading-relaxed">
              Attend at least two evaluated exams in the same subject to see
              improvement or decline trends.
            </p>
          )}
        </div>
      </section>

      {/* F. Detailed Exam History Table */}
      <section className="bg-white rounded-xl border border-[#E2E8F2] overflow-hidden">
        <div className="p-5 border-b border-[#E2E8F2] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
              Exam History
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Search, filter, and sort all completed examination records
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search exams..."
                className="pl-8 pr-3 py-1.5 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg"
              />
            </div>
            <select
              value={historySubject}
              onChange={(e) => setHistorySubject(e.target.value)}
              aria-label="Filter history by subject"
              className="px-2.5 py-1.5 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg"
            >
              {allSubjects.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'All Subjects' : s}
                </option>
              ))}
            </select>
            <select
              value={historySort}
              onChange={(e) =>
                setHistorySort(
                  e.target.value as
                    | 'date-desc'
                    | 'date-asc'
                    | 'pct-desc'
                    | 'pct-asc'
                    | 'marks-desc'
                )
              }
              aria-label="Sort exam history"
              className="px-2.5 py-1.5 text-xs bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg"
            >
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="pct-desc">Highest %</option>
              <option value="pct-asc">Lowest %</option>
              <option value="marks-desc">Highest Marks</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-[#F8FAFD] border-b border-[#E2E8F2] text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Exam Name</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Exam Date</th>
                <th className="py-3 px-4 text-right">Marks Obtained</th>
                <th className="py-3 px-4 text-right">Max Marks</th>
                <th className="py-3 px-4 text-right">%</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-sm">
              {filteredHistory.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-sm text-slate-500"
                  >
                    No examination history matches your filters.
                  </td>
                </tr>
              ) : (
                filteredHistory.map((res) => {
                  const evaluated = isResultEvaluated(res);
                  return (
                    <tr key={res.id} className="hover:bg-[#F8FAFD]">
                      <td className="py-3.5 px-6">
                        <p className="font-medium text-[#0B1F3A]">
                          {res.examTitle.replace(/\s*\(Completed\)\s*$/i, '')}
                        </p>
                        <p className="text-xs font-mono text-slate-500">
                          {res.examCode}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {res.subject}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {res.submittedAt}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-medium text-[#0B1F3A] tabular-nums">
                        {evaluated ? res.marksObtained : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-500 tabular-nums">
                        {res.totalMarks}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#1D4ED8] tabular-nums">
                        {evaluated ? `${res.percentage}%` : '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge
                          status={evaluated ? res.status : 'Pending Evaluation'}
                        />
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => onViewResult(res.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] cursor-pointer whitespace-nowrap"
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
