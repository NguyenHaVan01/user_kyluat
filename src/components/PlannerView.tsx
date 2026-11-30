import React, { useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  Clock,
  NotebookPen,
  Pencil,
  Plus,
  Repeat,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { addDaysToDateKey, getTodayKey, MODE_LABELS, SESSION_LABELS } from '../constants';
import { DisciplinePlan, PlanMode, SessionSlot } from '../types';

interface PlannerViewProps {
  plans: DisciplinePlan[];
  onAddPlan: (input: {
    title: string;
    mode: PlanMode;
    sessionSlot: SessionSlot;
    dateKey: string;
    targetMinutes: number;
    reminderTime: string;
    note: string;
  }) => Promise<void>;
  onUpdatePlan: (
    planId: string,
    input: {
      title: string;
      mode: PlanMode;
      sessionSlot: SessionSlot;
      dateKey: string;
      targetMinutes: number;
      reminderTime: string;
      note: string;
      reflectionNote?: string;
    }
  ) => Promise<void>;
  onSaveReflection: (planId: string, reflectionNote: string) => Promise<void>;
  onTogglePlan: (plan: DisciplinePlan) => Promise<void>;
  onDeletePlan: (planId: string) => Promise<void>;
  onOpenStudyWithPlan?: (planTitle: string, minutes: number) => void;
}

export const PlannerView: React.FC<PlannerViewProps> = ({
  plans,
  onAddPlan,
  onUpdatePlan,
  onSaveReflection,
  onTogglePlan,
  onDeletePlan,
  onOpenStudyWithPlan,
}) => {
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week'>('all');
  const [modeFilter, setModeFilter] = useState<'all' | PlanMode>('all');
  const [sessionFilter, setSessionFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening'>('all');
  const [searchText, setSearchText] = useState('');

  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<PlanMode>('day');
  const [sessionSlot, setSessionSlot] = useState<SessionSlot>('morning');
  const [dateKey, setDateKey] = useState(getTodayKey());
  const [targetMinutes, setTargetMinutes] = useState(30);
  const [reminderTime, setReminderTime] = useState('08:00');
  const [note, setNote] = useState('');
  const [repeat7Days, setRepeat7Days] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Hộp thoại sửa mục tiêu
  const [editingPlan, setEditingPlan] = useState<DisciplinePlan | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editMode, setEditMode] = useState<PlanMode>('day');
  const [editSessionSlot, setEditSessionSlot] = useState<SessionSlot>('morning');
  const [editDateKey, setEditDateKey] = useState('');
  const [editTargetMinutes, setEditTargetMinutes] = useState(30);
  const [editReminderTime, setEditReminderTime] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editReflectionNote, setEditReflectionNote] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Ghi chú rút kinh nghiệm sau khi hoàn thành
  const [reflectionPlanId, setReflectionPlanId] = useState<string | null>(null);
  const [reflectionDraft, setReflectionDraft] = useState('');
  const [savingReflection, setSavingReflection] = useState(false);

  const nowTime = useMemo(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }, []);
  const todayKey = getTodayKey();
  const weekEndKey = useMemo(() => addDaysToDateKey(todayKey, 6), [todayKey]);

  const dueReminders = useMemo(() => {
    return plans.filter(
      (p) =>
        !p.completed &&
        p.dateKey === todayKey &&
        p.reminderTime &&
        p.reminderTime <= nowTime
    );
  }, [plans, todayKey, nowTime]);

  const filteredPlans = useMemo(() => {
    return plans.filter((p) => {
      if (dateFilter === 'today' && p.dateKey !== todayKey) return false;
      if (dateFilter === 'week' && (p.dateKey < todayKey || p.dateKey > weekEndKey)) {
        return false;
      }
      if (modeFilter !== 'all' && p.mode !== modeFilter) return false;
      if (sessionFilter !== 'all' && p.sessionSlot !== sessionFilter) return false;
      if (
        searchText.trim() &&
        !p.title.toLowerCase().includes(searchText.trim().toLowerCase()) &&
        !p.note.toLowerCase().includes(searchText.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [plans, dateFilter, todayKey, weekEndKey, modeFilter, sessionFilter, searchText]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    try {
      const daysToCreate = repeat7Days ? 7 : 1;
      for (let i = 0; i < daysToCreate; i++) {
        await onAddPlan({
          title,
          mode,
          sessionSlot,
          dateKey: i === 0 ? dateKey : addDaysToDateKey(dateKey, i),
          targetMinutes,
          reminderTime,
          note,
        });
      }
      setTitle('');
      setNote('');
      setRepeat7Days(false);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (plan: DisciplinePlan) => {
    setEditingPlan(plan);
    setEditTitle(plan.title);
    setEditMode(plan.mode);
    setEditSessionSlot(plan.sessionSlot);
    setEditDateKey(plan.dateKey);
    setEditTargetMinutes(plan.targetMinutes);
    setEditReminderTime(plan.reminderTime);
    setEditNote(plan.note);
    setEditReflectionNote(plan.reflectionNote || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan || !editTitle.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      await onUpdatePlan(editingPlan.id, {
        title: editTitle,
        mode: editMode,
        sessionSlot: editSessionSlot,
        dateKey: editDateKey,
        targetMinutes: editTargetMinutes,
        reminderTime: editReminderTime,
        note: editNote,
        reflectionNote: editReflectionNote,
      });
      setEditingPlan(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleAndPromptReflection = async (plan: DisciplinePlan) => {
    const markingDone = !plan.completed;
    await onTogglePlan(plan);
    if (markingDone) {
      setReflectionPlanId(plan.id);
      setReflectionDraft(plan.reflectionNote || '');
    } else if (reflectionPlanId === plan.id) {
      setReflectionPlanId(null);
    }
  };

  const openReflectionEditor = (plan: DisciplinePlan) => {
    setReflectionPlanId(plan.id);
    setReflectionDraft(plan.reflectionNote || '');
  };

  const handleSaveReflection = async (planId: string) => {
    if (savingReflection) return;
    setSavingReflection(true);
    try {
      await onSaveReflection(planId, reflectionDraft);
      setReflectionPlanId(null);
    } finally {
      setSavingReflection(false);
    }
  };

  const handleRepeatToday = async (plan: DisciplinePlan) => {
    await onAddPlan({
      title: plan.title,
      mode: plan.mode,
      sessionSlot: plan.sessionSlot,
      dateKey: todayKey,
      targetMinutes: plan.targetMinutes,
      reminderTime: plan.reminderTime,
      note: plan.note,
    });
  };

  return (
    <div className="space-y-6">
      {/* Nhắc nhở đến hạn trong ngày */}
      {dueReminders.length > 0 && (
        <div
          role="alert"
          className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                Có {dueReminders.length} mục tiêu đã đến giờ nhắc nhở hôm nay
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                {dueReminders.map((r) => `${r.title} (${r.reminderTime})`).join(' · ')}
              </p>
            </div>
          </div>
          {onOpenStudyWithPlan && (
            <button
              type="button"
              onClick={() =>
                onOpenStudyWithPlan(dueReminders[0].title, dueReminders[0].targetMinutes)
              }
              className="px-3.5 py-2 text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Vào Phòng học ngay
            </button>
          )}
        </div>
      )}

      {/* Khối nhập mục tiêu mới */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Thêm mục tiêu kỷ luật mới
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chọn chế độ Tuần, Ngày hoặc Buổi và giờ nhắc nhở cụ thể
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Tên mục tiêu cụ thể
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Học 40 từ vựng IELTS hoặc chạy bộ 3km"
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Chế độ theo dõi
            </label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as PlanMode)}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
            >
              <option value="day">Kế hoạch Ngày</option>
              <option value="session">Kế hoạch Buổi</option>
              <option value="week">Kế hoạch Tuần</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Buổi thực hiện
            </label>
            <select
              value={sessionSlot}
              onChange={(e) => setSessionSlot(e.target.value as SessionSlot)}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
            >
              <option value="morning">Buổi sáng</option>
              <option value="afternoon">Buổi chiều</option>
              <option value="evening">Buổi tối</option>
              <option value="all">Cả ngày</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Ngày áp dụng
            </label>
            <input
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Phút tập trung
            </label>
            <input
              type="number"
              min={1}
              max={600}
              value={targetMinutes}
              onChange={(e) => setTargetMinutes(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Giờ nhắc nhở
            </label>
            <input
              type="time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
            />
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Ghi chú hoặc tiêu chí hoàn thành
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú ngắn..."
                className="flex-1 px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
              />
              <button
                type="submit"
                disabled={submitting || !title.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {repeat7Days ? 'Thêm cho 7 ngày' : 'Thêm mục tiêu'}
              </button>
            </div>
          </div>

          <div className="md:col-span-12 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={repeat7Days}
                onChange={(e) => setRepeat7Days(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600 accent-emerald-600"
              />
              <span>Tự động lặp lại mục tiêu này cho 7 ngày liên tiếp (tạo thói quen hằng ngày)</span>
            </label>
          </div>
        </div>
      </form>

      {/* Bộ lọc & Danh sách lịch trình */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { id: 'all', label: 'Mọi ngày' },
                  { id: 'today', label: 'Hôm nay' },
                  { id: 'week', label: '7 ngày tới' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDateFilter(d.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    dateFilter === d.id
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'week', label: 'Theo Tuần' },
                  { id: 'day', label: 'Theo Ngày' },
                  { id: 'session', label: 'Theo Buổi' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModeFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    modeFilter === tab.id
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { id: 'all', label: 'Mọi buổi' },
                  { id: 'morning', label: 'Sáng' },
                  { id: 'afternoon', label: 'Chiều' },
                  { id: 'evening', label: 'Tối' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSessionFilter(s.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    sessionFilter === s.id
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Tìm mục tiêu..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
            />
          </div>
        </div>

        {filteredPlans.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <Calendar className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Chưa có mục tiêu nào phù hợp bộ lọc
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Hãy thêm mục tiêu mới ở biểu mẫu phía trên để bắt đầu theo dõi kỷ luật.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredPlans.map((plan) => {
              const isOverdueReminder =
                !plan.completed &&
                plan.dateKey === todayKey &&
                plan.reminderTime &&
                plan.reminderTime <= nowTime;

              return (
                <div
                  key={plan.id}
                  className="py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 px-2 rounded-lg transition-colors space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleToggleAndPromptReflection(plan)}
                        aria-label={
                          plan.completed
                            ? `Bỏ đánh dấu hoàn thành ${plan.title}`
                            : `Đánh dấu hoàn thành ${plan.title}`
                        }
                        className={`mt-0.5 w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          plan.completed
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-emerald-500'
                        }`}
                      >
                        {plan.completed && <Check className="w-4 h-4" />}
                      </button>

                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            plan.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {plan.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>{MODE_LABELS[plan.mode]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{SESSION_LABELS[plan.sessionSlot]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{plan.dateKey}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{plan.targetMinutes} phút</span>
                          {plan.reminderTime && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`font-mono tabular-nums ${
                                  isOverdueReminder
                                    ? 'text-amber-600 dark:text-amber-400 font-medium'
                                    : ''
                                }`}
                              >
                                Nhắc lúc {plan.reminderTime}
                              </span>
                            </>
                          )}
                        </div>
                        {plan.note && (
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            {plan.note}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 pl-9 sm:pl-0">
                      {!plan.completed && onOpenStudyWithPlan && (
                        <button
                          type="button"
                          onClick={() => onOpenStudyWithPlan(plan.title, plan.targetMinutes)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          Tập trung
                        </button>
                      )}
                      {plan.completed && reflectionPlanId !== plan.id && (
                        <button
                          type="button"
                          onClick={() => openReflectionEditor(plan)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <NotebookPen className="w-3.5 h-3.5" />
                          {plan.reflectionNote ? 'Sửa rút kinh nghiệm' : 'Thêm rút kinh nghiệm'}
                        </button>
                      )}
                      {plan.dateKey !== todayKey && (
                        <button
                          type="button"
                          onClick={() => handleRepeatToday(plan)}
                          title="Nhân bản mục tiêu này sang hôm nay"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Repeat className="w-3.5 h-3.5" />
                          Lặp hôm nay
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(plan)}
                        aria-label={`Sửa mục tiêu ${plan.title}`}
                        className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-md transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePlan(plan.id)}
                        aria-label={`Xóa mục tiêu ${plan.title}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Khung hiển thị ghi chú rút kinh nghiệm đã lưu */}
                  {plan.completed && plan.reflectionNote && reflectionPlanId !== plan.id && (
                    <div className="ml-9 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/60 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200">
                      <div className="flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300 mb-1">
                        <NotebookPen className="w-3.5 h-3.5 shrink-0" />
                        <span>Ghi chú chi tiết & rút kinh nghiệm sau hoàn thành</span>
                      </div>
                      <p className="whitespace-pre-line leading-relaxed">{plan.reflectionNote}</p>
                    </div>
                  )}

                  {/* Trình nhập nhanh ghi chú rút kinh nghiệm ngay sau khi hoàn thành */}
                  {reflectionPlanId === plan.id && (
                    <div className="ml-9 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`reflection-${plan.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
                        >
                          <NotebookPen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          Ghi chú chi tiết hoặc bài học rút kinh nghiệm sau khi hoàn thành
                        </label>
                        <span className="text-[11px] font-mono tabular-nums text-slate-400">
                          {reflectionDraft.length}/600
                        </span>
                      </div>
                      <textarea
                        id={`reflection-${plan.id}`}
                        rows={3}
                        maxLength={600}
                        value={reflectionDraft}
                        onChange={(e) => setReflectionDraft(e.target.value)}
                        placeholder="Ví dụ: Kết quả đạt được, điều gì giúp bạn tập trung tốt hoặc cần cải thiện vào lần sau..."
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setReflectionPlanId(null)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          Đóng
                        </button>
                        <button
                          type="button"
                          disabled={savingReflection}
                          onClick={() => handleSaveReflection(plan.id)}
                          className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg cursor-pointer transition-colors"
                        >
                          {savingReflection ? 'Đang lưu...' : 'Lưu rút kinh nghiệm'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal chỉnh sửa mục tiêu */}
      {editingPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-plan-title"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 id="edit-plan-title" className="text-base font-semibold text-slate-900 dark:text-white">
                Chỉnh sửa mục tiêu kỷ luật
              </h3>
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                aria-label="Đóng"
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Tên mục tiêu
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Chế độ
                </label>
                <select
                  value={editMode}
                  onChange={(e) => setEditMode(e.target.value as PlanMode)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="day">Kế hoạch Ngày</option>
                  <option value="session">Kế hoạch Buổi</option>
                  <option value="week">Kế hoạch Tuần</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Buổi thực hiện
                </label>
                <select
                  value={editSessionSlot}
                  onChange={(e) => setEditSessionSlot(e.target.value as SessionSlot)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="morning">Buổi sáng</option>
                  <option value="afternoon">Buổi chiều</option>
                  <option value="evening">Buổi tối</option>
                  <option value="all">Cả ngày</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Ngày áp dụng
                </label>
                <input
                  type="date"
                  value={editDateKey}
                  onChange={(e) => setEditDateKey(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Phút
                </label>
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={editTargetMinutes}
                  onChange={(e) => setEditTargetMinutes(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Giờ nhắc
                </label>
                <input
                  type="time"
                  value={editReminderTime}
                  onChange={(e) => setEditReminderTime(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Ghi chú kế hoạch ban đầu
              </label>
              <input
                type="text"
                maxLength={300}
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Ghi chú chi tiết / Rút kinh nghiệm sau hoàn thành
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {editReflectionNote.length}/600
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={600}
                value={editReflectionNote}
                onChange={(e) => setEditReflectionNote(e.target.value)}
                placeholder="Ghi lại kết quả hoặc bài học rút ra sau khi hoàn thành mục tiêu..."
                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingEdit || !editTitle.trim()}
                className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 rounded-lg cursor-pointer"
              >
                {savingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
