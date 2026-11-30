import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Award, CheckCircle2, Flame, Lock, LogOut, Medal, Moon, ShieldCheck, Sun, Upload, X } from 'lucide-react';
import {
  ADMIN_EMAIL,
  compressImageToDataUrl,
  DISCIPLINE_RANKS,
  DisciplineStreakStats,
  MonthlyAchievementSummary,
  STUDY_BACKDROP_PRESETS,
} from '../constants';
import { UserProfile } from '../types';

interface ProfileModalProps {
  isOpen: boolean;
  user: User | null;
  profile: UserProfile;
  streakStats: DisciplineStreakStats;
  monthlySummary: MonthlyAchievementSummary;
  onClose: () => void;
  onUpdateProfile: (
    patch: Partial<
      Pick<
        UserProfile,
        | 'displayName'
        | 'motto'
        | 'avatarData'
        | 'studyBackdrop'
        | 'focusDefaultMinutes'
        | 'breakLimitMinutes'
        | 'themeMode'
      >
    >
  ) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenAdminPortal?: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  user,
  profile,
  streakStats,
  monthlySummary,
  onClose,
  onUpdateProfile,
  onSignInGoogle,
  onSignOut,
  onOpenAdminPortal,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [motto, setMotto] = useState(profile.motto);
  const [avatarData, setAvatarData] = useState(profile.avatarData);
  const [studyBackdrop, setStudyBackdrop] = useState(profile.studyBackdrop);
  const [focusDefaultMinutes, setFocusDefaultMinutes] = useState(profile.focusDefaultMinutes);
  const [breakLimitMinutes, setBreakLimitMinutes] = useState(profile.breakLimitMinutes);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const isAdmin = Boolean(user && user.email === ADMIN_EMAIL && user.emailVerified);

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const compressed = await compressImageToDataUrl(file, 400, 140000);
      setAvatarData(compressed);
    } catch {
      setErrorMsg('Không thể tải ảnh đại diện này.');
    }
  };

  const handleUploadBackdrop = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const compressed = await compressImageToDataUrl(file, 1280, 260000);
      setStudyBackdrop(compressed);
    } catch {
      setErrorMsg('Không thể tải ảnh nền phòng học này.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      await onUpdateProfile({
        displayName,
        motto,
        avatarData,
        studyBackdrop,
        focusDefaultMinutes,
        breakLimitMinutes,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể lưu cài đặt.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="profile-modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Cá nhân hóa tài khoản & Không gian học
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {user
                ? `Đang đồng bộ theo tài khoản Google: ${user.email}`
                : 'Đang dùng chế độ trải nghiệm trên máy. Đăng nhập Google để lưu riêng theo tài khoản.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Huy hiệu & Hạng Kỷ Luật */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${streakStats.rank.accentClass}`}
              >
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Hạng kỷ luật hiện tại · Cấp {streakStats.rank.level}/6
                </div>
                <div className="text-base font-bold text-slate-900 dark:text-white">
                  {streakStats.rank.title}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
              <div>
                <span className="text-slate-500 dark:text-slate-400">Chuỗi: </span>
                <span className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  {streakStats.currentStreak} ngày
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Kỷ lục: </span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {streakStats.bestStreak} ngày
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300">
            {streakStats.rank.description}
            {streakStats.nextRank && (
              <span>
                {' '}
                Còn{' '}
                <strong className="font-mono tabular-nums">
                  {streakStats.nextRank.minDays - streakStats.currentStreak}
                </strong>{' '}
                ngày hoàn thành 100% mục tiêu nữa để lên hạng{' '}
                <strong>{streakStats.nextRank.title}</strong>.
              </span>
            )}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
            {DISCIPLINE_RANKS.map((tier) => {
              const unlocked = streakStats.currentStreak >= tier.minDays;
              return (
                <div
                  key={tier.level}
                  className={`px-2.5 py-2 rounded-lg border text-xs ${
                    unlocked
                      ? tier.accentClass
                      : 'border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 bg-white/60 dark:bg-slate-900/40'
                  }`}
                >
                  <div className="font-semibold">
                    {tier.level}. {tier.title}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums opacity-85">
                    Từ {tier.minDays} ngày
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Huy hiệu thành tựu tháng */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Medal className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Huy hiệu {monthlySummary.monthLabel}
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {monthlySummary.unlockedCount}/{monthlySummary.totalCount} đã mở · {monthlySummary.focusHours} giờ · {monthlySummary.completedTodos} To-do
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {monthlySummary.achievements.map((ach) => (
              <div
                key={ach.id}
                className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                  ach.unlocked
                    ? ach.accentClass
                    : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-white/60 dark:bg-slate-900/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-semibold truncate">{ach.title}</div>
                  <div className="text-[11px] font-mono tabular-nums opacity-85">
                    {ach.current}/{ach.target} {ach.unitLabel} ({ach.progressPercent}%)
                  </div>
                </div>
                {ach.unlocked ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Lock className="w-3.5 h-3.5 opacity-60 shrink-0" />
                )}
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          {/* Ảnh đại diện & Tên */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center">
              {avatarData ? (
                <img
                  src={avatarData}
                  alt="Ảnh đại diện cá nhân"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-lg font-bold text-slate-600 dark:text-slate-300">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Đổi ảnh đại diện
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadAvatar}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateProfile({
                      themeMode: profile.themeMode === 'dark' ? 'light' : 'dark',
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg cursor-pointer"
                >
                  {profile.themeMode === 'dark' ? (
                    <>
                      <Sun className="w-3.5 h-3.5" />
                      Chế độ Sáng
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5" />
                      Chế độ Tối
                    </>
                  )}
                </button>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Mọi hình ảnh và thông số được lưu riêng biệt cho tài khoản của bạn (miễn phí trên gói chuẩn).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Tên hiển thị cá nhân
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Tập trung (phút)
                </label>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={focusDefaultMinutes}
                  onChange={(e) => setFocusDefaultMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Nghỉ tối đa (phút)
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={breakLimitMinutes}
                  onChange={(e) => setBreakLimitMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Châm ngôn kỷ luật cá nhân
            </label>
            <input
              type="text"
              maxLength={200}
              value={motto}
              onChange={(e) => setMotto(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>

          {/* Chọn ảnh nền phòng học cá nhân */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Hình nền Phòng học cá nhân
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Tải ảnh bàn học riêng của bạn
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadBackdrop}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {STUDY_BACKDROP_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setStudyBackdrop(preset.src)}
                  className={`relative aspect-[16/9] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                    studyBackdrop === preset.src
                      ? 'border-emerald-600'
                      : 'border-slate-200 dark:border-slate-700 opacity-80 hover:opacity-100'
                  }`}
                >
                  <img
                    src={preset.src}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 py-1 text-left">
                    <span className="text-[11px] font-medium text-white">{preset.label}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">{errorMsg}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              {user ? (
                <button
                  type="button"
                  onClick={async () => {
                    await onSignOut();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Đăng xuất
                </button>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    await onSignInGoogle();
                    onClose();
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                >
                  Đăng nhập Google để đồng bộ
                </button>
              )}

              {isAdmin && onOpenAdminPortal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdminPortal();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-lg cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Mở trang Quản trị Admin
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 rounded-lg cursor-pointer"
              >
                {saving ? 'Đang lưu...' : 'Lưu cá nhân hóa'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
