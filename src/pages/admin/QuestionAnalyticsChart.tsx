import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ExamResultRecord, QuestionRecord } from '../../types/exam';

interface QuestionAnalyticsChartProps {
  questions: QuestionRecord[];
  results: ExamResultRecord[];
}

interface TopicStat {
  topic: string;
  shortTopic: string;
  Easy: number;
  Medium: number;
  Hard: number;
  totalQuestions: number;
  successRate: number;
  attempts: number;
  isLiveData: boolean;
}

const BASELINE_SUCCESS_RATES: Record<string, number> = {
  Normalization: 78,
  'SQL Commands': 88,
  'ER Modeling': 84,
  'Relational Algebra': 72,
  'Relational Constraints': 80,
  'SQL Queries': 82,
  'SQL Joins': 74,
  Architecture: 69,
  Transactions: 86,
  'Concurrency Control': 64,
  Recovery: 61,
  Indexing: 75,
};

function shortenLabel(label: string): string {
  return label.length > 14 ? `${label.slice(0, 12)}…` : label;
}

export function QuestionAnalyticsChart({
  questions,
  results,
}: QuestionAnalyticsChartProps) {
  const [view, setView] = useState<'difficulty' | 'success'>('difficulty');

  const topicStats = useMemo<TopicStat[]>(() => {
    const attemptMap = new Map<string, { correct: number; total: number }>();
    results.forEach((res) => {
      res.answers.forEach((ans) => {
        const prev = attemptMap.get(ans.topic) ?? { correct: 0, total: 0 };
        prev.total += 1;
        if (ans.selectedIndex !== null && ans.selectedIndex === ans.correctIndex) {
          prev.correct += 1;
        }
        attemptMap.set(ans.topic, prev);
      });
    });

    const map = new Map<string, TopicStat>();
    questions.forEach((q) => {
      const entry = map.get(q.topic) ?? {
        topic: q.topic,
        shortTopic: shortenLabel(q.topic),
        Easy: 0,
        Medium: 0,
        Hard: 0,
        totalQuestions: 0,
        successRate: BASELINE_SUCCESS_RATES[q.topic] ?? 76,
        attempts: 0,
        isLiveData: false,
      };
      entry[q.difficulty] += 1;
      entry.totalQuestions += 1;

      const attempt = attemptMap.get(q.topic);
      if (attempt && attempt.total > 0) {
        entry.attempts = attempt.total;
        entry.successRate = Math.round((attempt.correct / attempt.total) * 100);
        entry.isLiveData = true;
      }

      map.set(q.topic, entry);
    });

    return Array.from(map.values()).sort(
      (a, b) => b.totalQuestions - a.totalQuestions
    );
  }, [questions, results]);

  const totals = useMemo(() => {
    let Easy = 0;
    let Medium = 0;
    let Hard = 0;
    questions.forEach((q) => {
      if (q.difficulty === 'Easy') Easy += 1;
      else if (q.difficulty === 'Medium') Medium += 1;
      else Hard += 1;
    });

    const avgSuccess =
      topicStats.length > 0
        ? Math.round(
            topicStats.reduce((sum, t) => sum + t.successRate, 0) /
              topicStats.length
          )
        : 0;

    return { Easy, Medium, Hard, avgSuccess };
  }, [questions, topicStats]);

  if (topicStats.length === 0) {
    return null;
  }

  return (
    <section className="bg-white rounded-xl border border-[#E2E8F2] p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-semibold font-display text-[#0B1F3A]">
            {view === 'difficulty'
              ? 'Difficulty Breakdown per Topic'
              : 'Success Rate per Topic'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {view === 'difficulty'
              ? 'Stacked count of Easy, Medium, and Hard MCQs across filtered topics'
              : 'Combines live submitted answers with baseline cohort metrics'}
          </p>
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-[#F1F5FA] rounded-lg border border-[#E2E8F2] w-fit shrink-0"
          role="tablist"
          aria-label="Chart view"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === 'difficulty'}
            onClick={() => setView('difficulty')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              view === 'difficulty'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            Difficulty Breakdown
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'success'}
            onClick={() => setView('success')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              view === 'success'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            Success Rate (%)
          </button>
        </div>
      </div>

      <div className="w-full h-[270px]">
        <ResponsiveContainer width="100%" height="100%">
          {view === 'difficulty' ? (
            <BarChart
              data={topicStats}
              margin={{ top: 8, right: 12, left: -16, bottom: 8 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E2E8F2"
              />
              <XAxis
                dataKey="shortTopic"
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={{ stroke: '#E2E8F2' }}
                tickLine={false}
                interval={0}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#F1F5FA' }}
                contentStyle={{
                  backgroundColor: '#0B1F3A',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  padding: '10px 12px',
                }}
                labelStyle={{
                  color: '#BFDBFE',
                  fontWeight: 600,
                  marginBottom: '4px',
                }}
                labelFormatter={(_label, payload) =>
                  payload?.[0]?.payload?.topic ?? String(_label)
                }
              />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              />
              <Bar
                dataKey="Easy"
                stackId="a"
                fill="#38BDF8"
                radius={[0, 0, 0, 0]}
                maxBarSize={44}
              />
              <Bar
                dataKey="Medium"
                stackId="a"
                fill="#2563EB"
                radius={[0, 0, 0, 0]}
                maxBarSize={44}
              />
              <Bar
                dataKey="Hard"
                stackId="a"
                fill="#0B1F3A"
                radius={[4, 4, 0, 0]}
                maxBarSize={44}
              />
            </BarChart>
          ) : (
            <BarChart
              data={topicStats}
              margin={{ top: 8, right: 12, left: -10, bottom: 8 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E2E8F2"
              />
              <XAxis
                dataKey="shortTopic"
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={{ stroke: '#E2E8F2' }}
                tickLine={false}
                interval={0}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#F1F5FA' }}
                contentStyle={{
                  backgroundColor: '#0B1F3A',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  padding: '10px 12px',
                }}
                labelStyle={{
                  color: '#BFDBFE',
                  fontWeight: 600,
                  marginBottom: '4px',
                }}
                formatter={(value, _name, item) => [
                  `${value}%${
                    item?.payload?.isLiveData
                      ? ` (${item.payload.attempts} graded)`
                      : ' (baseline)'
                  }`,
                  'Success Rate',
                ]}
                labelFormatter={(_label, payload) =>
                  payload?.[0]?.payload?.topic ?? String(_label)
                }
              />
              <Bar
                dataKey="successRate"
                name="Success Rate"
                radius={[6, 6, 0, 0]}
                maxBarSize={44}
              >
                {topicStats.map((entry) => (
                  <Cell
                    key={entry.topic}
                    fill={
                      entry.successRate >= 80
                        ? '#1D4ED8'
                        : entry.successRate >= 65
                        ? '#0284C7'
                        : '#0B1F3A'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Bottom Summary Strip */}
      <div className="mt-4 pt-3.5 border-t border-[#EEF2F7] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
        <span>
          {topicStats.length} topics · Easy: {totals.Easy} · Medium:{' '}
          {totals.Medium} · Hard: {totals.Hard}
        </span>
        <span className="font-medium text-[#0B1F3A]">
          Avg topic success rate: {totals.avgSuccess}%
        </span>
      </div>
    </section>
  );
}
