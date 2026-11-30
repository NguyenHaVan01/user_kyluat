import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  MinusCircle,
  XCircle,
} from 'lucide-react';
import {
  calculateDisciplineStreak,
  getLastNDays,
  getTodayKey,
} from '../constants';
import { DisciplinePlan, EvidenceTodo, FocusSession } from '../types';

interface WeeklyDisciplinePanelProps {
  plans: DisciplinePlan[];
  todos: EvidenceTodo[];
  focusSessions: FocusSession[];
  onOpenPlanner: () => void;
  onOpenTodos: () => void;
}

type DayDisciplineStatus = 'perfect' | 'partial' | 'in_progress' | 'missed' | 'empty';

export const WeeklyDisciplinePanel: React.FC<WeeklyDisciplinePanelProps> = ({
  plans,
  todos,
  focusSessions,
  onOpenPlanner,
  onOpenTodos,
}) => {
  const todayKey = getTodayKey();
  const [selectedDayKey, setSelectedDayKey] = useState<string>(todayKey);

  const days = useMemo(() => getLastNDays(7), []);
  const streakStats = useMemo(
    () => calculateDisciplineStreak(plans, todos),
    [plans, todos]
  );

  const weekEntries = useMemo(() => {
    return days.map((day) => {
      const dayPlans = plans.filter((p) => p.dateKey === day.key);
      const dayTodos = todos.filter((t) => t.dateKey === day.key);
      const total = dayPlans.length + dayTodos.length;
      const done =
        dayPlans.filter((p) => p.completed).length +
        dayTodos.filter((t) => t.completed).length;
      const percent = total > 0 ? Math.round((done / total) * 100) : 0;
      const isToday = day.key === todayKey;

      const focusMinutes =
        focusSessions
          .filter((s) => s.dateKey === day.key)
          .reduce((acc, s) => acc + s.minutes, 0) +
        dayPlans
          .filter((p) => p.completed)
          .reduce((acc, p) => acc + p.targetMinutes, 0) +
        dayTodos
          .filter((t) => t.completed)
          .reduce((acc, t) => acc + t.focusMinutes, 0);

      let status: DayDisciplineStatus = 'empty';
      if (total > 0) {
        if (done === total) {
          status = 'perfect';
        } else if (done > 0) {
          status = 'partial';
        } else {
          status = isToday ? 'in_progress' : 'missed';
        }
      }

      return {
        ...day,
        isToday,
        dayPlans,
        dayTodos,
        total,
        done,
        percent,
        focusMinutes,
        status,
      };
    });
  }, [days, plans, todos, focusSessions, todayKey]);

  const perfectDaysInWeek = useMemo(
    () => weekEntries.filter((d) => d.status === 'perfect').length,
    [weekEntries]
  );

  const selectedEntry =
    weekEntries.find((d) => d.key === selectedDayKey) ||
    weekEntries[weekEntries.length - 1];

  const getStatusMeta = (status: DayDisciplineStatus) => {
    switch (status) {
      case 'perfect':
        return {
          label: 'Đạt 100%',
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />,
          cardClass:
            'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/80',
          barClass: 'bg-emerald-600 dark:bg-emerald-500',
          textClass: 'text-emerald-800 dark:text-emerald-300',
        };
      case 'partial':
        return {
          label: 'Đang tiến triển',
          icon: <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />,
          cardClass:
            'bg-amber-50/60 dark:bg-amber-950/25 border-amber-200 dark:border-amber-800/80',
          barClass: 'bg-amber-500 dark:bg-amber-400',
          textClass: 'text-amber-800 dark:text-amber-300',
        };
      case 'in_progress':
        return {
          label: 'Chưa xong',
          icon: <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />,
          cardClass:
            'bg-blue-50/50 dark:bg-blue-950/25 border-blue-200 dark:border-blue-800/80',
          barClass: 'bg-blue-500 dark:bg-blue-400',
          textClass: 'text-blue-800 dark:text-blue-300',
        };
      case 'missed':
        return {
          label: 'Chưa đạt',
          icon: <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />,
          cardClass:
            'bg-rose-50/60 dark:bg-rose-950/25 border-rose-200 dark:border-rose-900/80',
          barClass: 'bg-rose-500 dark:bg-rose-400',
          textClass: 'text-rose-800 dark:text-rose-300',
        };
      default:
        return {
          label: 'Chưa có mục tiêu',
          icon: <MinusCircle className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />,
          cardClass:
            'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800',
          barClass: 'bg-slate-300 dark:bg-slate-700',
          textClass: 'text-slate-500 dark:text-slate-400',
        };
    }
  };

  return (
    <section
      aria-label="Lịch sử đà kỷ luật 7 ngày gần nhất"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
    >
      {/* Tiêu đề & tóm tắt đà kỷ luật dạng chữ gọn gàng */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Đà kỷ luật 7 ngày gần nhất
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200 font-mono tabular-nums">
              <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              Chuỗi hiện tại: {streakStats.currentStreak} ngày
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Kỷ lục: {streakStats.bestStreak} ngày
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Đạt 100% tuần qua: {perfectDaysInWeek}/7 ngày
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenPlanner}
            className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Xem Kế hoạch
          </button>
        </div>
      </div>

      {/* Lưới 7 ngày gần nhất */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {weekEntries.map((day) => {
          const meta = getStatusMeta(day.status);
          const isSelected = selectedEntry.key === day.key;

          return (
            <button
              key={day.key}
              type="button"
              onClick={() => setSelectedDayKey(day.key)}
              aria-pressed={isSelected}
              className={`text-left rounded-lg border p-3 transition-colors cursor-pointer flex flex-col justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60 ${
                meta.cardClass
              } ${
                isSelected
                  ? 'ring-2 ring-slate-900/80 dark:ring-emerald-400/80'
                  : 'hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums truncate">
                  {day.shortLabel}
                </span>
                {meta.icon}
              </div>

              <div className="space-y-1.5">
                <div className={`text-[11px] font-medium truncate ${meta.textClass}`}>
                  {day.isToday && day.status !== 'perfect'
                    ? `Hôm nay · ${meta.label}`
                    : meta.label}
                </div>

                <div className="h-1.5 w-full bg-white/80 dark:bg-slate-900/70 rounded-full overflow-hidden">
                  <div
                    style={{
                      width: `${day.total > 0 ? Math.max(day.done > 0 ? 12 : 4, day.percent) : 0}%`,
                    }}
                    className={`h-full rounded-full transition-all duration-200 ${meta.barClass}`}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                  <span>
                    {day.done}/{day.total} mục
                  </span>
                  <span>{day.total > 0 ? `${day.percent}%` : '—'}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Chi tiết các mục tiêu của ngày đang chọn */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {selectedEntry.fullLabel}
              {selectedEntry.isToday ? ' (Hôm nay)' : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Hoàn thành {selectedEntry.done}/{selectedEntry.total} mục tiêu
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {selectedEntry.focusMinutes} phút tập trung
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenTodos}
              className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:underline whitespace-nowrap cursor-pointer"
            >
              To-do bằng chứng
            </button>
          </div>
        </div>

        {selectedEntry.total === 0 ? (
          <div className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>Ngày này chưa có kế hoạch hoặc To-do nào được ghi nhận.</span>
            <button
              type="button"
              onClick={onOpenPlanner}
              className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 rounded-md whitespace-nowrap cursor-pointer transition-colors"
            >
              Thêm mục tiêu ngay
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 divide-y md:divide-y-0 divide-slate-200/70 dark:divide-slate-800/70">
            {[
              ...selectedEntry.dayPlans.map((p) => ({
                id: `p_${p.id}`,
                title: p.title,
                completed: p.completed,
                kind: 'Kế hoạch',
                minutes: p.targetMinutes,
              })),
              ...selectedEntry.dayTodos.map((t) => ({
                id: `t_${t.id}`,
                title: t.title,
                completed: t.completed,
                kind: 'To-do bằng chứng',
                minutes: t.focusMinutes,
              })),
            ].map((item) => (
              <div
                key={item.id}
                className="py-2 flex items-center justify-between gap-3 text-xs border-b border-slate-100 dark:border-slate-800/70 last:border-b-0"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {item.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                  )}
                  <span
                    className={`truncate ${
                      item.completed
                        ? 'text-slate-500 dark:text-slate-400 line-through'
                        : 'text-slate-800 dark:text-slate-200 font-medium'
                    }`}
                  >
                    {item.title}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 shrink-0 whitespace-nowrap font-mono tabular-nums">
                  <span>{item.kind}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.minutes}p</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
