import { useState } from 'react';

interface PerformancePoint {
  label: string;
  avgScore: number;
  passRate: number;
  submissions: number;
}

interface PerformanceChartProps {
  data: PerformancePoint[];
}

export function PerformanceChart({ data }: PerformanceChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [metric, setMetric] = useState<'avgScore' | 'passRate'>('avgScore');

  const activePoint = hoveredIndex !== null ? data[hoveredIndex] : null;
  const ticks = [100, 75, 50, 25, 0];

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-semibold font-display text-[#0B1F3A]">
            Student Performance Trend
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Database Systems assessment cohorts · Semester IV
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F1F5FA] rounded-lg border border-[#E2E8F2]">
          <button
            type="button"
            onClick={() => setMetric('avgScore')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              metric === 'avgScore'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            Avg Score
          </button>
          <button
            type="button"
            onClick={() => setMetric('passRate')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              metric === 'passRate'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            Pass Rate
          </button>
        </div>
      </div>

      {/* Chart Area */}
      <div className="relative flex-1 min-h-[240px] flex flex-col justify-end pt-2">
        <div className="relative h-[200px] flex">
          {/* Y-Axis Labels */}
          <div className="flex flex-col justify-between pr-3 text-right text-[11px] font-mono text-slate-400 tabular-nums shrink-0 pb-1">
            {ticks.map((tick) => (
              <span key={tick}>{tick}%</span>
            ))}
          </div>

          {/* Grid + Bars */}
          <div className="relative flex-1 flex flex-col justify-between">
            {ticks.map((tick) => (
              <div
                key={tick}
                className="w-full border-t border-dashed border-[#E2E8F2]"
              />
            ))}

            <div className="absolute inset-0 grid grid-cols-6 gap-2 sm:gap-4 items-end px-1 sm:px-3">
              {data.map((point, idx) => {
                const value =
                  metric === 'avgScore' ? point.avgScore : point.passRate;
                const isHovered = hoveredIndex === idx;
                return (
                  <div
                    key={point.label}
                    className="h-full flex flex-col items-center justify-end group cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onFocus={() => setHoveredIndex(idx)}
                    onBlur={() => setHoveredIndex(null)}
                    tabIndex={0}
                    aria-label={`${point.label}: ${value}%`}
                  >
                    <span
                      className={`mb-1.5 text-[11px] font-mono font-semibold tabular-nums transition-opacity ${
                        isHovered
                          ? 'opacity-100 text-[#0B1F3A]'
                          : 'opacity-70 text-slate-500'
                      }`}
                    >
                      {value}%
                    </span>
                    <div
                      className={`w-full max-w-[44px] rounded-t-md transition-colors duration-150 ${
                        metric === 'avgScore'
                          ? isHovered
                            ? 'bg-[#0B1F3A]'
                            : 'bg-[#2563EB]'
                          : isHovered
                          ? 'bg-[#0B1F3A]'
                          : 'bg-[#0284C7]'
                      }`}
                      style={{ height: `${Math.max(8, value)}%` }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* X-Axis Labels */}
        <div className="flex mt-2.5">
          <div className="w-[38px] shrink-0" />
          <div className="flex-1 grid grid-cols-6 gap-2 sm:gap-4 px-1 sm:px-3">
            {data.map((point, idx) => (
              <p
                key={point.label}
                className={`text-[11px] text-center truncate transition-colors ${
                  hoveredIndex === idx
                    ? 'text-[#0B1F3A] font-semibold'
                    : 'text-slate-500'
                }`}
              >
                {point.label}
              </p>
            ))}
          </div>
        </div>
      </div>

      {/* Hover Summary Strip */}
      <div className="mt-4 pt-3.5 border-t border-[#E2E8F2] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        {activePoint ? (
          <>
            <span className="font-semibold text-[#0B1F3A]">
              {activePoint.label}
            </span>
            <span className="tabular-nums">
              Avg {activePoint.avgScore}% · Pass rate {activePoint.passRate}% ·{' '}
              {activePoint.submissions} submissions
            </span>
          </>
        ) : (
          <>
            <span>Hover or focus a bar to inspect cohort breakdown</span>
            <span className="font-mono tabular-nums text-slate-500">
              {data.length} assessments tracked
            </span>
          </>
        )}
      </div>
    </div>
  );
}
