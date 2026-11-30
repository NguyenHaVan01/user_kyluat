import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  Calendar,
  CheckCircle2,
  Pencil,
  Star,
  Target,
  Trash2,
} from 'lucide-react';
import { getTodayKey } from '../constants';
import { DailyReview, DisciplinePlan, EvidenceTodo, FocusSession } from '../types';

interface DailyReviewViewProps {
  reviews: DailyReview[];
  plans: DisciplinePlan[];
  todos: EvidenceTodo[];
  focusSessions: FocusSession[];
  onSaveReview: (input: {
    dateKey: string;
    rating: number;
    summary: string;
    lessonLearned: string;
    tomorrowFocus: string;
  }) => Promise<void>;
  onDeleteReview: (reviewId: string) => Promise<void>;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Cần chấn chỉnh nhiều',
  2: 'Còn xao nhãng',
  3: 'Đạt mức ổn định',
  4: 'Tập trung & kỷ luật tốt',
  5: 'Xuất sắc trọn vẹn',
};

export const DailyReviewView: React.FC<DailyReviewViewProps> = ({
  reviews,
  plans,
  todos,
  focusSessions,
  onSaveReview,
  onDeleteReview,
}) => {
  const todayKey = getTodayKey();
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [rating, setRating] = useState(4);
  const [summary, setSummary] = useState('');
  const [lessonLearned, setLessonLearned] = useState('');
  const [tomorrowFocus, setTomorrowFocus] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  const existingForDate = useMemo(
    () => reviews.find((r) => r.dateKey === selectedDate) || null,
    [reviews, selectedDate]
  );

  // Tự động nạp lại nội dung nếu ngày đang chọn đã có nhận xét
  useEffect(() => {
    if (existingForDate) {
      setRating(existingForDate.rating);
      setSummary(existingForDate.summary);
      setLessonLearned(existingForDate.lessonLearned);
      setTomorrowFocus(existingForDate.tomorrowFocus);
    } else {
      setRating(4);
      setSummary('');
      setLessonLearned('');
      setTomorrowFocus('');
    }
  }, [existingForDate, selectedDate]);

  // Tóm tắt kết quả học tập & kỷ luật của ngày đang chọn
  const dayMetrics = useMemo(() => {
    const dayPlans = plans.filter((p) => p.dateKey === selectedDate);
    const donePlans = dayPlans.filter((p) => p.completed).length;
    const dayTodos = todos.filter((t) => t.dateKey === selectedDate);
    const doneTodos = dayTodos.filter((t) => t.completed).length;

    const focusMinutes =
      focusSessions
        .filter((s) => s.dateKey === selectedDate)
        .reduce((acc, s) => acc + s.minutes, 0) +
      dayPlans
        .filter((p) => p.completed)
        .reduce((acc, p) => acc + p.targetMinutes, 0) +
      dayTodos
        .filter((t) => t.completed)
        .reduce((acc, t) => acc + t.focusMinutes, 0);

    return {
      donePlans,
      totalPlans: dayPlans.length,
      doneTodos,
      totalTodos: dayTodos.length,
      focusMinutes,
    };
  }, [plans, todos, focusSessions, selectedDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim() || saving) return;
    setSaving(true);
    setSavedNotice('');
    try {
      await onSaveReview({
        dateKey: selectedDate,
        rating,
        summary,
        lessonLearned,
        tomorrowFocus,
      });
      setSavedNotice(`Đã lưu nhận xét cuối ngày ${selectedDate}!`);
      setTimeout(() => setSavedNotice(''), 3500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cột trái: Biểu mẫu viết nhận xét cuối ngày */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <BookOpenCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Nhận xét cuối ngày học tập
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Nhìn lại buổi học và mức độ kỷ luật của bản thân trước khi kết thúc ngày
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Chọn ngày tổng kết
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Số liệu tự động tổng hợp của ngày đang chọn */}
          <div className="grid grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3.5 text-xs">
            <div>
              <div className="text-slate-500 dark:text-slate-400">Kế hoạch ngày</div>
              <div className="mt-1 font-bold text-slate-900 dark:text-white font-mono tabular-nums text-sm">
                {dayMetrics.donePlans}/{dayMetrics.totalPlans} mục
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">To-do bằng chứng</div>
              <div className="mt-1 font-bold text-slate-900 dark:text-white font-mono tabular-nums text-sm">
                {dayMetrics.doneTodos}/{dayMetrics.totalTodos} việc
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Tổng tập trung</div>
              <div className="mt-1 font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums text-sm">
                {dayMetrics.focusMinutes} phút
              </div>
            </div>
          </div>

          {/* Tự chấm điểm mức độ kỷ luật */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Tự đánh giá sự tập trung hôm nay
              </label>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {rating}/5 · {RATING_LABELS[rating]}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= rating;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Đánh giá ${star} sao`}
                    className={`flex-1 py-2.5 rounded-lg border flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-400'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${active ? 'fill-amber-400 text-amber-500' : ''}`} />
                    <span className="font-mono tabular-nums">{star}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nội dung nhận xét cuối ngày */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Nhận xét tổng kết buổi / ngày học tập hôm nay *
              </label>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {summary.length}/800
              </span>
            </div>
            <textarea
              required
              rows={4}
              maxLength={800}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Hôm nay bạn đã học được những gì? Thời điểm nào tập trung nhất và điều gì khiến bạn mất tập trung?"
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Bài học rút kinh nghiệm
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={lessonLearned}
                onChange={(e) => setLessonLearned(e.target.value)}
                placeholder="Ví dụ: Để điện thoại xa bàn học giúp hoàn thành nhanh gấp đôi..."
                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Ưu tiên số 1 cho ngày mai
              </label>
              <textarea
                rows={3}
                maxLength={240}
                value={tomorrowFocus}
                onChange={(e) => setTomorrowFocus(e.target.value)}
                placeholder="Ví dụ: Dậy lúc 6h30 và giải trọn đề số 4 trước 9h sáng..."
                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              {savedNotice && (
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {savedNotice}
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={saving || !summary.trim()}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50 rounded-lg cursor-pointer transition-colors"
            >
              {saving
                ? 'Đang lưu...'
                : existingForDate
                  ? 'Cập nhật nhận xét ngày này'
                  : 'Lưu nhận xét cuối ngày'}
            </button>
          </div>
        </form>

        {/* Cột phải: Nhật ký các ngày đã nhận xét */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Nhật ký nhận xét cuối ngày
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Xem lại đánh giá học tập qua từng ngày
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {reviews.length} ngày
            </span>
          </div>

          {reviews.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl px-4">
              <Calendar className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Chưa có nhận xét cuối ngày nào
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Hãy viết vài dòng tổng kết cuối ngày ở biểu mẫu bên cạnh để theo dõi sự tiến bộ của chính mình.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className={`rounded-xl border p-4 space-y-2.5 transition-colors ${
                    rev.dateKey === selectedDate
                      ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                        {rev.dateKey}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        {rev.rating}/5
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedDate(rev.dateKey)}
                        aria-label={`Sửa nhận xét ngày ${rev.dateKey}`}
                        className="p-1 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteReview(rev.id)}
                        aria-label={`Xóa nhận xét ngày ${rev.dateKey}`}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                    {rev.summary}
                  </p>

                  {rev.lessonLearned && (
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-lg px-2.5 py-2">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        Rút kinh nghiệm:{' '}
                      </span>
                      {rev.lessonLearned}
                    </div>
                  )}

                  {rev.tomorrowFocus && (
                    <div className="flex items-start gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                      <Target className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                      <span>
                        <strong>Ưu tiên ngày mai:</strong> {rev.tomorrowFocus}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
