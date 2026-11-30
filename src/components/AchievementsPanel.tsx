import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Lock, Medal } from 'lucide-react';
import {
  AchievementCategory,
  MonthlyAchievementSummary,
} from '../constants';

interface AchievementsPanelProps {
  summary: MonthlyAchievementSummary;
  onOpenStudy: () => void;
  onOpenTodos: () => void;
}

export const AchievementsPanel: React.FC<AchievementsPanelProps> = ({
  summary,
  onOpenStudy,
  onOpenTodos,
}) => {
  const [filter, setFilter] = useState<'all' | AchievementCategory>('all');

  const visibleAchievements = useMemo(() => {
    if (filter === 'all') return summary.achievements;
    return summary.achievements.filter((a) => a.category === filter);
  }, [summary.achievements, filter]);

  return (
    <section
      aria-label="Huy hiệu thành tựu tháng"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <Medal className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Huy hiệu thành tựu {summary.monthLabel}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Đã đạt {summary.unlockedCount}/{summary.totalCount} huy hiệu
            </span>
            <span aria-hidden="true">·</span>
            <span>{summary.focusHours} giờ tập trung tháng này</span>
            <span aria-hidden="true">·</span>
            <span>{summary.completedTodos} To-do bằng chứng tháng này</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'all'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Tất cả ({summary.totalCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('focus')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'focus'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Giờ tập trung
            </button>
            <button
              type="button"
              onClick={() => setFilter('todos')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'todos'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              To-do tháng
            </button>
          </div>
        </div>
      </div>

      {/* Lưới các huy hiệu thành tựu */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {visibleAchievements.map((item) => (
          <div
            key={item.id}
            className={`rounded-lg border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
              item.unlocked
                ? item.accentClass
                : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="text-[11px] font-medium opacity-80">
                  {item.tierLabel} · {item.category === 'focus' ? 'Tập trung' : 'To-do'}
                </div>
                {item.unlocked ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Đã đạt
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">
                    <Lock className="w-3 h-3" />
                    Chưa đạt
                  </span>
                )}
              </div>

              <div>
                <h4
                  className={`text-sm font-semibold leading-snug ${
                    item.unlocked
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {item.title}
                </h4>
                <p className="text-xs opacity-80 mt-0.5 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="h-1.5 w-full bg-white/80 dark:bg-slate-900/70 rounded-full overflow-hidden">
                <div
                  style={{ width: `${item.progressPercent}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    item.unlocked
                      ? 'bg-emerald-600 dark:bg-emerald-400'
                      : 'bg-slate-400 dark:bg-slate-600'
                  }`}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums opacity-85">
                <span>
                  {item.current}/{item.target} {item.unitLabel}
                </span>
                <span>{item.progressPercent}%</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Đường dẫn hành động trực tiếp để cày thành tựu */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span>
          Huy hiệu tự động mở khóa theo dữ liệu thực tế trong {summary.monthLabel}.
        </span>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenStudy}
            className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5" />
            Tăng giờ tập trung
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenTodos}
            className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 hover:underline whitespace-nowrap cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Hoàn thành To-do bằng chứng
          </button>
        </div>
      </div>
    </section>
  );
};
