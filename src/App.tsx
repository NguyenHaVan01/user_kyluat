import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  BellRing,
  BookOpenCheck,
  Camera,
  Check,
  Clock,
  Flame,
  Lock,
  Megaphone,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Wrench,
} from 'lucide-react';
import { AchievementsPanel } from './components/AchievementsPanel';
import { AdminPortal } from './components/AdminPortal';
import { ChartsSection } from './components/ChartsSection';
import { DailyReviewView } from './components/DailyReviewView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EvidenceTodoView } from './components/EvidenceTodoView';
import { PlannerView } from './components/PlannerView';
import { ProfileModal } from './components/ProfileModal';
import { StudyRoomView } from './components/StudyRoomView';
import { WeeklyDisciplinePanel } from './components/WeeklyDisciplinePanel';
import {
  ADMIN_EMAIL,
  calculateDisciplineStreak,
  calculateMonthlyAchievements,
  getTodayKey,
  MISSING_EVIDENCE_WARNINGS,
  MODE_LABELS,
  playAlertChime,
  SESSION_LABELS,
} from './constants';
import { useDisciplineStore } from './hooks/useDisciplineStore';
import { ActiveTab, EvidenceTodo } from './types';

function checkIsAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname === '/admin' ||
    window.location.search.includes('admin=1') ||
    window.location.hash === '#/admin'
  );
}

function MainApp() {
  const {
    user,
    authReady,
    dataLoading,
    authError,
    profile,
    plans,
    todos,
    focusSessions,
    dailyReviews,
    siteConfig,
    moderation,
    signInGoogle,
    signOutAccount,
    updateProfile,
    addPlan,
    updatePlan,
    savePlanReflection,
    togglePlanComplete,
    deletePlan,
    addTodo,
    updateTodo,
    completeTodoWithEvidence,
    reopenTodo,
    deleteTodo,
    logFocusSession,
    saveDailyReview,
    deleteDailyReview,
  } = useDisciplineStore();

  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(checkIsAdminRoute);
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [studySeed, setStudySeed] = useState<{
    title?: string;
    minutes?: number;
    todoId?: string;
  }>({});
  const [activeToastReminder, setActiveToastReminder] = useState<string | null>(null);
  const [overviewEvidenceAlert, setOverviewEvidenceAlert] = useState<{
    todo: EvidenceTodo;
    message: string;
  } | null>(null);
  const [pendingOpenTodoId, setPendingOpenTodoId] = useState<string | null>(null);
  const notifiedPlanIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const syncRoute = () => setIsAdminRoute(checkIsAdminRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const navigateToAdmin = () => {
    window.history.pushState({}, '', '/admin');
    setIsAdminRoute(true);
  };

  const navigateToHome = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
  };

  // Kiểm tra nhắc nhở lịch trình đến hạn mỗi 30 giây
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const today = getTodayKey(now);
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      for (const p of plans) {
        if (
          !p.completed &&
          p.dateKey === today &&
          p.reminderTime === hhmm &&
          !notifiedPlanIdsRef.current.has(p.id)
        ) {
          notifiedPlanIdsRef.current.add(p.id);
          playAlertChime('reminder');
          setActiveToastReminder(`Đến giờ thực hiện: ${p.title} (${p.reminderTime})`);
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              new Notification('Nhắc nhở Lịch trình — Study for Myself', {
                body: `${p.title} (${p.reminderTime})`,
              });
            } catch {
              // Bỏ qua nếu trình duyệt chặn Notification
            }
          }
        }
      }
    };

    checkReminders();
    const timer = window.setInterval(checkReminders, 30000);
    return () => window.clearInterval(timer);
  }, [plans]);

  const todayKey = getTodayKey();
  const todayPlans = useMemo(
    () => plans.filter((p) => p.dateKey === todayKey),
    [plans, todayKey]
  );
  const pendingTodos = useMemo(
    () => todos.filter((t) => !t.completed),
    [todos]
  );
  const streakStats = useMemo(
    () => calculateDisciplineStreak(plans, todos),
    [plans, todos]
  );
  const monthlySummary = useMemo(
    () => calculateMonthlyAchievements(plans, todos, focusSessions),
    [plans, todos, focusSessions]
  );
  const todayReview = useMemo(
    () => dailyReviews.find((r) => r.dateKey === todayKey) || null,
    [dailyReviews, todayKey]
  );

  const openStudyWithPlan = (title: string, minutes: number) => {
    setStudySeed({ title, minutes });
    setActiveTab('study');
  };

  const openStudyWithTodo = (todo: EvidenceTodo) => {
    setStudySeed({
      title: todo.title,
      minutes: todo.focusMinutes || 25,
      todoId: todo.id,
    });
    setActiveTab('study');
  };

  const openTodoEvidenceFromStudy = (todoId: string) => {
    setPendingOpenTodoId(todoId);
    setActiveTab('todos');
  };

  const handleOverviewTodoCheck = async (todo: EvidenceTodo) => {
    if (!todo.evidenceImage || todo.evidenceImage.length < 10) {
      const base =
        MISSING_EVIDENCE_WARNINGS[
          Math.floor(Math.random() * MISSING_EVIDENCE_WARNINGS.length)
        ];
      const custom =
        profile.customReminders.length > 0
          ? ` (${profile.customReminders[Math.floor(Math.random() * profile.customReminders.length)]})`
          : '';
      const message = `${base}${custom}`;
      setOverviewEvidenceAlert({ todo, message });
      playAlertChime('break_overtime');
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('Thiếu ảnh bằng chứng — Study for Myself', {
            body: `${todo.title}: ${message}`,
          });
        } catch {
          // Bỏ qua nếu trình duyệt chặn Notification
        }
      }
      return;
    }
    await completeTodoWithEvidence(todo, todo.evidenceImage, todo.focusMinutes);
  };

  const isAdminUser = Boolean(user && user.email === ADMIN_EMAIL && user.emailVerified);

  // Trang web riêng biệt dành cho Quản trị viên (/admin)
  if (isAdminRoute) {
    return (
      <AdminPortal
        user={user}
        authReady={authReady}
        onSignInGoogle={signInGoogle}
        onSignOut={signOutAccount}
        onBackToMainSite={navigateToHome}
      />
    );
  }

  // Màn hình khóa tài khoản nếu Admin đã tạm khóa người dùng này
  if (user && moderation?.status === 'suspended') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
            <Lock className="w-6 h-6 shrink-0" />
            <h1 className="text-lg font-bold">Tài khoản đang bị tạm khóa</h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {moderation.reason || 'Tài khoản của bạn đã bị tạm khóa quyền truy cập bởi Quản trị viên.'}
          </p>
          <div className="pt-2 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500 font-mono truncate">{user.email}</span>
            <button
              type="button"
              onClick={signOutAccount}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 rounded-lg cursor-pointer shrink-0"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Chế độ Bảo trì toàn hệ thống (ngoại trừ Quản trị viên)
  if (siteConfig.maintenanceMode && !isAdminUser) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 text-amber-600 dark:text-amber-400">
            <Wrench className="w-6 h-6 shrink-0" />
            <h1 className="text-lg font-bold">Hệ thống đang bảo trì</h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {siteConfig.maintenanceMessage}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
            {!user ? (
              <button
                type="button"
                onClick={signInGoogle}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-emerald-600 rounded-lg cursor-pointer"
              >
                Đăng nhập Quản trị viên
              </button>
            ) : (
              <button
                type="button"
                onClick={signOutAccount}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer"
              >
                Đăng xuất ({user.email})
              </button>
            )}
            <button
              type="button"
              onClick={navigateToAdmin}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Cổng Quản trị
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Bắt buộc đăng nhập Google nếu Admin đã tắt chế độ dùng thử
  if (!siteConfig.allowGuestDemo && authReady && !user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white font-display">
              Study for Myself
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              Quản trị viên hiện yêu cầu đăng nhập tài khoản Google để sử dụng ứng dụng và lưu dữ liệu kỷ luật cá nhân.
            </p>
          </div>
          {authError && (
            <p className="text-xs text-red-600 dark:text-red-400">{authError}</p>
          )}
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={signInGoogle}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Đăng nhập bằng Google
            </button>
            <button
              type="button"
              onClick={navigateToAdmin}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer py-1"
            >
              Truy cập trang Quản trị Admin
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'overview', label: 'Tổng quan' },
    { id: 'planner', label: 'Kế hoạch' },
    { id: 'todos', label: 'To-do bằng chứng' },
    { id: 'study', label: 'Phòng học' },
    { id: 'review', label: 'Tổng kết ngày' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Thanh điều hướng 3 vùng gọn gàng */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Vùng 1: Tên ứng dụng một dòng */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer font-display"
          >
            Study for Myself
          </button>

          {/* Vùng 2: 4 liên kết điều hướng dạng chữ sạch sẽ */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Điều hướng chính">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-emerald-600 text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Vùng 3: 1 nút hành động tài khoản */}
          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                {profile.avatarData ? (
                  <img
                    src={profile.avatarData}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {profile.displayName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="text-xs font-medium text-slate-800 dark:text-slate-100 max-w-[120px] truncate whitespace-nowrap">
                  {profile.displayName}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={signInGoogle}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Đăng nhập Google
              </button>
            )}
          </div>
        </div>

        {/* Điều hướng trên màn hình nhỏ */}
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 px-3 py-1.5 flex items-center justify-between gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Thông báo ghim toàn trang từ Quản trị viên */}
      {siteConfig.announcement.trim() && (
        <div
          className={`px-4 py-2.5 text-xs font-medium border-b ${
            siteConfig.announcementType === 'warning'
              ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200'
              : 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-900 text-blue-900 dark:text-blue-200'
          }`}
        >
          <div className="max-w-7xl mx-auto flex items-center gap-2">
            {siteConfig.announcementType === 'warning' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <Megaphone className="w-4 h-4 shrink-0" />
            )}
            <span>{siteConfig.announcement}</span>
          </div>
        </div>
      )}

      {/* Nhắc riêng cho Admin khi hệ thống đang bật chế độ bảo trì */}
      {siteConfig.maintenanceMode && isAdminUser && (
        <div className="bg-slate-900 text-amber-300 px-4 py-2 text-xs border-b border-slate-800">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <span>Chế độ Bảo trì đang BẬT — chỉ bạn (Quản trị viên) mới nhìn thấy trang này.</span>
            <button
              type="button"
              onClick={navigateToAdmin}
              className="font-semibold underline cursor-pointer shrink-0"
            >
              Mở trang Quản trị
            </button>
          </div>
        </div>
      )}

      {/* Thông báo nhắc nhở đến giờ */}
      {activeToastReminder && (
        <div className="bg-emerald-700 text-white px-4 py-2.5 text-xs font-medium">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 shrink-0" />
              <span>{activeToastReminder}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveToastReminder(null)}
              className="underline cursor-pointer shrink-0"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {authError && (
        <div className="bg-red-50 dark:bg-red-950/60 border-b border-red-200 dark:border-red-900 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
          <div className="max-w-7xl mx-auto">{authError}</div>
        </div>
      )}

      {/* Nội dung chính */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* Thanh giới thiệu cá nhân hóa tài khoản */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {profile.avatarData ? (
              <img
                src={profile.avatarData}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-slate-900 dark:bg-emerald-600 text-white font-bold text-lg flex items-center justify-center shrink-0">
                {profile.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
                Xin chào, {profile.displayName}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                {profile.motto || 'Kỷ luật mỗi ngày tạo nên tự do dài lâu.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Huy hiệu Chuỗi & Hạng Kỷ Luật trên thẻ hồ sơ */}
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${streakStats.rank.accentClass}`}
            >
              <Award className="w-4 h-4 shrink-0" />
              <div className="leading-tight">
                <div className="text-xs font-bold whitespace-nowrap">
                  Hạng {streakStats.rank.title}
                </div>
                <div className="text-[11px] font-mono tabular-nums opacity-85 whitespace-nowrap inline-flex items-center gap-1">
                  <Flame className="w-3 h-3" />
                  {streakStats.currentStreak} ngày 100% · {monthlySummary.unlockedCount}/{monthlySummary.totalCount} huy hiệu
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Cá nhân hóa & Giao diện
            </button>
          </div>
        </div>

        {dataLoading && user ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <div className="space-y-8">
                {overviewEvidenceAlert && (
                  <div
                    role="alert"
                    className="bg-red-600 text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <BellRing className="w-6 h-6 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-bold">
                          Chưa thể hoàn thành: {overviewEvidenceAlert.todo.title}
                        </p>
                        <p className="text-sm text-red-50 mt-0.5">
                          {overviewEvidenceAlert.message}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setPendingOpenTodoId(overviewEvidenceAlert.todo.id);
                          setOverviewEvidenceAlert(null);
                          setActiveTab('todos');
                        }}
                        className="px-4 py-2 text-xs font-semibold bg-white text-red-700 hover:bg-red-50 rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                      >
                        Nộp ảnh bằng chứng ngay
                      </button>
                      <button
                        type="button"
                        onClick={() => setOverviewEvidenceAlert(null)}
                        className="px-3 py-2 text-xs font-medium text-red-100 hover:text-white cursor-pointer"
                      >
                        Đã hiểu
                      </button>
                    </div>
                  </div>
                )}

                <ChartsSection
                  plans={plans}
                  todos={todos}
                  focusSessions={focusSessions}
                />

                <WeeklyDisciplinePanel
                  plans={plans}
                  todos={todos}
                  focusSessions={focusSessions}
                  onOpenPlanner={() => setActiveTab('planner')}
                  onOpenTodos={() => setActiveTab('todos')}
                />

                <AchievementsPanel
                  summary={monthlySummary}
                  onOpenStudy={() => setActiveTab('study')}
                  onOpenTodos={() => setActiveTab('todos')}
                />

                {/* Tác vụ nhanh hôm nay: Tích phát là biểu đồ nhảy số ngay */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                          Lịch trình hôm nay (Tích chọn để cập nhật biểu đồ)
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Ngày {todayKey}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('planner')}
                        className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Quản lý toàn bộ kế hoạch
                      </button>
                    </div>

                    {todayPlans.length === 0 ? (
                      <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Hôm nay chưa có mục tiêu nào.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('planner')}
                          className="mt-2 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 dark:bg-emerald-600 rounded-lg cursor-pointer"
                        >
                          Tạo mục tiêu ngay
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-slate-800">
                        {todayPlans.map((plan) => (
                          <div
                            key={plan.id}
                            className="py-3 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <button
                                type="button"
                                onClick={() => togglePlanComplete(plan)}
                                className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                  plan.completed
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'border-slate-300 dark:border-slate-600 hover:border-emerald-500'
                                }`}
                                aria-label={`Đánh dấu ${plan.title}`}
                              >
                                {plan.completed && <Check className="w-4 h-4" />}
                              </button>
                              <div className="min-w-0">
                                <p
                                  className={`text-sm font-medium truncate ${
                                    plan.completed
                                      ? 'line-through text-slate-400'
                                      : 'text-slate-900 dark:text-slate-100'
                                  }`}
                                >
                                  {plan.title}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  {MODE_LABELS[plan.mode]} · {SESSION_LABELS[plan.sessionSlot]} ·{' '}
                                  <span className="font-mono tabular-nums">
                                    {plan.targetMinutes} phút
                                  </span>
                                </p>
                              </div>
                            </div>

                            {!plan.completed && (
                              <button
                                type="button"
                                onClick={() => openStudyWithPlan(plan.title, plan.targetMinutes)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Clock className="w-3.5 h-3.5" />
                                Học ngay
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* To-do chờ ảnh bằng chứng */}
                  <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                          To-do chờ ảnh bằng chứng
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Phải nộp ảnh xác thực để ghi nhận hoàn thành
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('todos')}
                        className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Mở danh sách
                      </button>
                    </div>

                    {pendingTodos.length === 0 ? (
                      <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Không còn việc nào đang chờ nộp bằng chứng.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('todos')}
                          className="mt-2 px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-600 rounded-lg cursor-pointer"
                        >
                          Thêm To-do mới
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {pendingTodos.slice(0, 4).map((t) => (
                          <div
                            key={t.id}
                            className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <button
                                type="button"
                                onClick={() => handleOverviewTodoCheck(t)}
                                aria-label={`Đánh dấu hoàn thành ${t.title}`}
                                className="w-6 h-6 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-emerald-500 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                  {t.title}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                                  {t.focusMinutes} phút · {t.dateKey}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setPendingOpenTodoId(t.id);
                                setActiveTab('todos');
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              Nộp ảnh
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Thẻ truy cập nhanh nhận xét cuối ngày học tập */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <BookOpenCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        Nhận xét cuối ngày học tập
                      </h3>
                      {todayReview && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          {todayReview.rating}/5
                        </span>
                      )}
                    </div>
                    {todayReview ? (
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {todayReview.summary}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Chưa viết nhận xét cuối ngày hôm nay ({todayKey}). Ghi lại tự đánh giá, bài học và ưu tiên ngày mai để giữ kỷ luật bền vững.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('review')}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    {todayReview ? 'Xem & chỉnh sửa' : 'Viết nhận xét cuối ngày'}
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'planner' && (
              <PlannerView
                plans={plans}
                onAddPlan={addPlan}
                onUpdatePlan={updatePlan}
                onSaveReflection={savePlanReflection}
                onTogglePlan={togglePlanComplete}
                onDeletePlan={deletePlan}
                onOpenStudyWithPlan={openStudyWithPlan}
              />
            )}

            {activeTab === 'todos' && (
              <EvidenceTodoView
                todos={todos}
                customReminders={profile.customReminders}
                initialOpenTodoId={pendingOpenTodoId}
                onClearInitialOpenTodo={() => setPendingOpenTodoId(null)}
                onAddTodo={addTodo}
                onUpdateTodo={updateTodo}
                onCompleteTodo={completeTodoWithEvidence}
                onReopenTodo={reopenTodo}
                onDeleteTodo={deleteTodo}
                onOpenStudyWithTodo={openStudyWithTodo}
              />
            )}

            {activeTab === 'study' && (
              <StudyRoomView
                profile={profile}
                initialGoalTitle={studySeed.title}
                initialMinutes={studySeed.minutes}
                activeTodoId={studySeed.todoId}
                recentSessions={focusSessions}
                onOpenTodoEvidence={openTodoEvidenceFromStudy}
                onUpdateProfile={updateProfile}
                onLogFocusSession={logFocusSession}
              />
            )}

            {activeTab === 'review' && (
              <DailyReviewView
                reviews={dailyReviews}
                plans={plans}
                todos={todos}
                focusSessions={focusSessions}
                onSaveReview={saveDailyReview}
                onDeleteReview={deleteDailyReview}
              />
            )}
          </>
        )}
      </main>

      {isAdminUser && (
        <footer className="border-t border-slate-200 dark:border-slate-800 py-4 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Study for Myself · Không gian kỷ luật cá nhân</span>
            <button
              type="button"
              onClick={navigateToAdmin}
              className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Trang Quản Trị Admin
            </button>
          </div>
        </footer>
      )}

      <ProfileModal
        key={`${profile.displayName}-${profile.studyBackdrop}-${profileModalOpen}`}
        isOpen={profileModalOpen}
        user={user}
        profile={profile}
        streakStats={streakStats}
        monthlySummary={monthlySummary}
        onClose={() => setProfileModalOpen(false)}
        onUpdateProfile={updateProfile}
        onSignInGoogle={signInGoogle}
        onSignOut={signOutAccount}
        onOpenAdminPortal={navigateToAdmin}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
