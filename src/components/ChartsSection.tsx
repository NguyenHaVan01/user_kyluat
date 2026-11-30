import React, { useMemo, useState } from 'react';
import { BarChart3, Clock, CheckCircle2, Flame } from 'lucide-react';
import {
  calculateDisciplineStreak,
  getLastNDays,
  getTodayKey,
  SESSION_LABELS,
} from '../constants';
import { DisciplinePlan, EvidenceTodo, FocusSession } from '../types';

interface ChartsSectionProps {
  plans: DisciplinePlan[];
  todos: EvidenceTodo[];
  focusSessions: FocusSession[];
}

export const ChartsSection: React.FC<ChartsSectionProps> = ({
  plans,
  todos,
  focusSessions,
}) => {
  const [chartMetric, setChartMetric] = useState<'rate' | 'minutes'>('rate');
  const [dayRange, setDayRange] = useState<7 | 30>(7);
  const [hoveredDayKey, setHoveredDayKey] = useState<string | null>(null);

  const days = useMemo(() => getLastNDays(dayRange), [dayRange]);
  const todayKey = getTodayKey();

  const dailyStats = useMemo(() => {
    return days.map((day) => {
      const dayPlans = plans.filter((p) => p.dateKey === day.key);
      const dayTodos = todos.filter((t) => t.dateKey === day.key);
      const totalItems = dayPlans.length + dayTodos.length;
      const doneItems =
        dayPlans.filter((p) => p.completed).length +
        dayTodos.filter((t) => t.completed).length;

      const rate = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

      const sessionMins = focusSessions
        .filter((s) => s.dateKey === day.key)
        .reduce((acc, s) => acc + s.minutes, 0);
      const planMins = dayPlans
        .filter((p) => p.completed)
        .reduce((acc, p) => acc + p.targetMinutes, 0);
      const todoMins = dayTodos
        .filter((t) => t.completed)
        .reduce((acc, t) => acc + t.focusMinutes, 0);

      const totalMinutes = sessionMins + planMins + todoMins;

      return {
        ...day,
        totalItems,
        doneItems,
        rate,
        totalMinutes,
      };
    });
  }, [days, plans, todos, focusSessions]);

  const maxMinutes = useMemo(() => {
    const max = Math.max(...dailyStats.map((d) => d.totalMinutes), 60);
    return Math.ceil(max / 30) * 30;
  }, [dailyStats]);

  const sessionBreakdown = useMemo(() => {
    const slots: Array<'morning' | 'afternoon' | 'evening'> = [
      'morning',
      'afternoon',
      'evening',
    ];
    return slots.map((slot) => {
      const slotPlans = plans.filter((p) => p.sessionSlot === slot);
      const donePlans = slotPlans.filter((p) => p.completed).length;
      const sessionFocusMins = focusSessions
        .filter((s) => s.sessionSlot === slot)
        .reduce((sum, s) => sum + s.minutes, 0);
      const planFocusMins = slotPlans
        .filter((p) => p.completed)
        .reduce((sum, p) => sum + p.targetMinutes, 0);

      const total = slotPlans.length;
      const percent = total > 0 ? Math.round((donePlans / total) * 100) : 0;
      return {
        slot,
        label: SESSION_LABELS[slot],
        done: donePlans,
        total,
        percent,
        minutes: sessionFocusMins + planFocusMins,
      };
    });
  }, [plans, focusSessions]);

  const modeBreakdown = useMemo(() => {
    const modes: Array<{ key: 'week' | 'day' | 'session'; label: string }> = [
      { key: 'week', label: 'Theo Tuần' },
      { key: 'day', label: 'Theo Ngày' },
      { key: 'session', label: 'Theo Buổi' },
    ];
    return modes.map((m) => {
      const items = plans.filter((p) => p.mode === m.key);
      const done = items.filter((p) => p.completed).length;
      const total = items.length;
      const percent = total > 0 ? Math.round((done / total) * 100) : 0;
      return { ...m, done, total, percent };
    });
  }, [plans]);

  const todayStats = dailyStats.find((d) => d.key === todayKey) || dailyStats[dailyStats.length - 1];
  const streakStats = useMemo(
    () => calculateDisciplineStreak(plans, todos),
    [plans, todos]
  );

  const totalCompletedAll =
    plans.filter((p) => p.completed).length + todos.filter((t) => t.completed).length;
  const totalItemsAll = plans.length + todos.length;
  const overallRate = totalItemsAll > 0 ? Math.round((totalCompletedAll / totalItemsAll) * 100) : 0;
  const totalFocusMinutesAll =
    focusSessions.reduce((s, x) => s + x.minutes, 0) +
    plans.filter((p) => p.completed).reduce((s, p) => s + p.targetMinutes, 0) +
    todos.filter((t) => t.completed).reduce((s, t) => s + t.focusMinutes, 0);

  const hoveredDay = dailyStats.find((d) => d.key === hoveredDayKey) || todayStats;

  return (
    <section className="space-y-6" aria-label="Thống kê tiến độ kỷ luật">
      {/* Hàng 4 chỉ số tóm tắt dạng lưới phẳng */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Tỷ lệ hoàn thành tổng</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {overallRate}%
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {totalCompletedAll}/{totalItemsAll} mục
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Thời gian tập trung tích lũy</span>
            <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {totalFocusMinutesAll}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              phút ({(totalFocusMinutesAll / 60).toFixed(1)} giờ)
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Hôm nay đã hoàn thành</span>
            <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {todayStats.doneItems}/{todayStats.totalItems}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {todayStats.totalMinutes} phút
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Chuỗi hoàn thành 100%</span>
            <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {streakStats.currentStreak}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              ngày · {streakStats.rank.title}
            </span>
          </div>
        </div>
      </div>

      {/* Hàng biểu đồ trực quan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Biểu đồ 7 ngày / 30 ngày */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Biểu đồ kỷ luật {dayRange} ngày gần nhất
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tự động cập nhật ngay khi bạn đánh dấu hoàn thành mục tiêu hoặc kết thúc phiên học
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setDayRange(7)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    dayRange === 7
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  7 ngày
                </button>
                <button
                  type="button"
                  onClick={() => setDayRange(30)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    dayRange === 30
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  30 ngày
                </button>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setChartMetric('rate')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chartMetric === 'rate'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Tỷ lệ (%)
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric('minutes')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chartMetric === 'minutes'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Phút tập trung
                </button>
              </div>
            </div>
          </div>

          {/* Chi tiết ngày đang chọn / rê chuột */}
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2 rounded-lg border border-slate-200/70 dark:border-slate-800">
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {hoveredDay.fullLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Hoàn thành: {hoveredDay.doneItems}/{hoveredDay.totalItems} ({hoveredDay.rate}%)
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Tập trung: {hoveredDay.totalMinutes} phút
            </span>
          </div>

          {/* Vùng cột biểu đồ */}
          <div
            className={`mt-6 h-56 flex items-end justify-between pt-6 border-b border-slate-200 dark:border-slate-800 pb-2 ${
              dayRange === 30 ? 'gap-1' : 'gap-2 sm:gap-4'
            }`}
          >
            {dailyStats.map((day, idx) => {
              const value = chartMetric === 'rate' ? day.rate : day.totalMinutes;
              const maxVal = chartMetric === 'rate' ? 100 : maxMinutes;
              const heightPct = maxVal > 0 ? Math.max(4, Math.round((value / maxVal) * 100)) : 4;
              const isToday = day.key === todayKey;
              const isActive = hoveredDay.key === day.key;
              const showCompactLabel = dayRange === 7 || idx % 5 === 0 || isToday;

              return (
                <button
                  key={day.key}
                  type="button"
                  onMouseEnter={() => setHoveredDayKey(day.key)}
                  onFocus={() => setHoveredDayKey(day.key)}
                  onClick={() => setHoveredDayKey(day.key)}
                  className="flex-1 h-full flex flex-col items-center justify-end gap-2 group cursor-pointer focus:outline-none min-w-0"
                >
                  {dayRange === 7 && (
                    <span className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {chartMetric === 'rate' ? `${day.rate}%` : `${day.totalMinutes}p`}
                    </span>
                  )}
                  <div
                    className={`w-full h-36 bg-slate-100 dark:bg-slate-800 rounded-md flex items-end overflow-hidden p-0.5 ${
                      dayRange === 30 ? 'max-w-[14px]' : 'max-w-[44px]'
                    }`}
                  >
                    <div
                      style={{ height: `${value === 0 ? 4 : heightPct}%` }}
                      className={`w-full rounded-sm transition-all duration-300 ${
                        value === 0
                          ? 'bg-slate-300 dark:bg-slate-700'
                          : chartMetric === 'rate'
                            ? isActive
                              ? 'bg-emerald-600 dark:bg-emerald-500'
                              : 'bg-emerald-500/85 dark:bg-emerald-500/80'
                            : isActive
                              ? 'bg-blue-600 dark:bg-blue-500'
                              : 'bg-blue-500/85 dark:bg-blue-500/80'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[10px] sm:text-[11px] whitespace-nowrap font-mono tabular-nums h-4 ${
                      isToday
                        ? 'font-semibold text-slate-900 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {dayRange === 7 ? day.shortLabel : showCompactLabel ? day.compactLabel : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Phân bổ theo Buổi & Chế độ */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-6">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Tiến độ theo Buổi trong ngày
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Theo dõi nhịp độ kỷ luật Sáng · Chiều · Tối
            </p>
            <div className="mt-4 space-y-4">
              {sessionBreakdown.map((item) => (
                <div key={item.slot} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {item.label}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {item.done}/{item.total} mục · {item.minutes} phút ({item.percent}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${item.percent}%` }}
                      className="h-full bg-emerald-600 dark:bg-emerald-500 rounded-full transition-all duration-300"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Tiến độ theo Chế độ kế hoạch
            </h4>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {modeBreakdown.map((m) => (
                <div
                  key={m.key}
                  className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 rounded-lg p-3"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400">{m.label}</div>
                  <div className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                    {m.percent}%
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {m.done}/{m.total} xong
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
