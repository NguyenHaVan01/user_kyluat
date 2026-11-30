import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { ADMIN_EMAIL, calculateDisciplineStreak } from '../constants';
import { useAdminStore } from '../hooks/useAdminStore';
import { UserProfile } from '../types';

type AdminSection = 'system' | 'users' | 'audit' | 'controls';

interface AdminPortalProps {
  user: User | null;
  authReady: boolean;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackToMainSite: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  user,
  authReady,
  onSignInGoogle,
  onSignOut,
  onBackToMainSite,
}) => {
  const {
    isAdmin,
    loading,
    users,
    plans,
    todos,
    focusSessions,
    moderations,
    siteConfig,
    setUserModerationStatus,
    updateSiteConfig,
    adminUpdateUserProfile,
    adminDeletePlan,
    adminDeleteTodo,
    adminDeleteUserProfile,
  } = useAdminStore(user, authReady);

  const [section, setSection] = useState<AdminSection>('system');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');

  // Chi tiết người dùng đang xem
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [suspendReason, setSuspendReason] = useState('Vi phạm quy định sử dụng hoặc gửi ảnh bằng chứng giả.');
  const [editName, setEditName] = useState('');
  const [editMotto, setEditMotto] = useState('');

  // Form cấu hình trang web
  const [maintenanceMode, setMaintenanceMode] = useState(siteConfig.maintenanceMode);
  const [maintenanceMessage, setMaintenanceMessage] = useState(siteConfig.maintenanceMessage);
  const [announcement, setAnnouncement] = useState(siteConfig.announcement);
  const [announcementType, setAnnouncementType] = useState<'info' | 'warning'>(
    siteConfig.announcementType
  );
  const [allowGuestDemo, setAllowGuestDemo] = useState(siteConfig.allowGuestDemo);
  const [configSavedMsg, setConfigSavedMsg] = useState('');

  // Đồng bộ form khi siteConfig tải từ Firestore
  React.useEffect(() => {
    setMaintenanceMode(siteConfig.maintenanceMode);
    setMaintenanceMessage(siteConfig.maintenanceMessage);
    setAnnouncement(siteConfig.announcement);
    setAnnouncementType(siteConfig.announcementType);
    setAllowGuestDemo(siteConfig.allowGuestDemo);
  }, [siteConfig]);

  const userRows = useMemo(() => {
    return users.map((u) => {
      const uPlans = plans.filter((p) => p.ownerId === u.ownerId);
      const uTodos = todos.filter((t) => t.ownerId === u.ownerId);
      const uSessions = focusSessions.filter((s) => s.ownerId === u.ownerId);
      const mod = moderations[u.ownerId];
      const status: 'active' | 'suspended' =
        mod?.status === 'suspended' ? 'suspended' : 'active';
      const streak = calculateDisciplineStreak(uPlans, uTodos);
      const focusMins =
        uSessions.reduce((s, x) => s + x.minutes, 0) +
        uPlans.filter((p) => p.completed).reduce((s, p) => s + p.targetMinutes, 0) +
        uTodos.filter((t) => t.completed).reduce((s, t) => s + t.focusMinutes, 0);

      return {
        profile: u,
        plans: uPlans,
        todos: uTodos,
        sessions: uSessions,
        status,
        reason: mod?.reason || '',
        streak,
        focusMins,
      };
    });
  }, [users, plans, todos, focusSessions, moderations]);

  const filteredUsers = useMemo(() => {
    return userRows.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchName = row.profile.displayName.toLowerCase().includes(q);
        const matchId = row.profile.ownerId.toLowerCase().includes(q);
        if (!matchName && !matchId) return false;
      }
      return true;
    });
  }, [userRows, statusFilter, searchQuery]);

  const userNameMap = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u) => map.set(u.ownerId, u.displayName));
    return map;
  }, [users]);

  const totalFocusMinutesAll = useMemo(() => {
    return userRows.reduce((sum, r) => sum + r.focusMins, 0);
  }, [userRows]);

  const suspendedCount = useMemo(() => {
    return userRows.filter((r) => r.status === 'suspended').length;
  }, [userRows]);

  const todosWithImages = useMemo(() => {
    return todos.filter((t) => t.evidenceImage && t.evidenceImage.length > 10);
  }, [todos]);

  const openUserDetail = (u: UserProfile) => {
    setSelectedUser(u);
    setEditName(u.displayName);
    setEditMotto(u.motto);
    setSuspendReason(
      moderations[u.ownerId]?.reason || 'Vi phạm quy định sử dụng hoặc gửi ảnh bằng chứng giả.'
    );
  };

  const handleSaveSiteConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSiteConfig({
      maintenanceMode,
      maintenanceMessage,
      announcement,
      announcementType,
      allowGuestDemo,
    });
    setConfigSavedMsg('Đã cập nhật cấu hình kiểm soát toàn trang web!');
    setTimeout(() => setConfigSavedMsg(''), 3500);
  };

  // Màn hình yêu cầu xác thực Admin riêng biệt
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <p className="text-sm text-slate-400">Đang kiểm tra phiên đăng nhập Quản trị...</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Cổng Quản Trị Admin — Study for Myself</h1>
              <p className="text-xs text-slate-400">Khu vực điều khiển dành riêng cho quản trị viên</p>
            </div>
          </div>

          {!user ? (
            <p className="text-sm text-slate-300 leading-relaxed">
              Vui lòng đăng nhập bằng tài khoản Google Quản trị viên (
              <span className="font-mono text-emerald-400">{ADMIN_EMAIL}</span>) để quản lý người dùng và nắm quyền kiểm soát toàn hệ thống.
            </p>
          ) : (
            <div className="bg-red-950/50 border border-red-800/80 rounded-xl p-4 text-xs text-red-200 space-y-1">
              <p className="font-semibold">Từ chối truy cập</p>
              <p>
                Tài khoản hiện tại (<span className="font-mono">{user.email}</span>) không phải là Quản trị viên được ủy quyền (<span className="font-mono">{ADMIN_EMAIL}</span>).
              </p>
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-2">
            {!user ? (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="w-full py-2.5 px-4 text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg cursor-pointer transition-colors"
              >
                Đăng nhập Google Quản trị viên
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignOut}
                className="w-full py-2.5 px-4 text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-lg cursor-pointer transition-colors"
              >
                Đăng xuất & đổi tài khoản khác
              </button>
            )}

            <button
              type="button"
              onClick={onBackToMainSite}
              className="w-full py-2 px-4 text-xs font-medium text-slate-400 hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Quay về trang web người dùng
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: { id: AdminSection; label: string; icon: React.ReactNode }[] = [
    { id: 'system', label: 'Tổng quan hệ thống', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'users', label: 'Quản lý người dùng', icon: <Users className="w-4 h-4" /> },
    { id: 'audit', label: 'Kiểm duyệt bằng chứng', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'controls', label: 'Điều khiển trang web', icon: <Settings className="w-4 h-4" /> },
  ];

  const selectedRow = selectedUser
    ? userRows.find((r) => r.profile.ownerId === selectedUser.ownerId) || null
    : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Thanh đầu trang Admin riêng biệt */}
      <header className="h-16 border-b border-slate-800 bg-slate-900 px-4 sm:px-6 flex items-center justify-between gap-8 sticky top-0 z-30">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-base font-bold tracking-tight text-white font-display">
            Quản Trị · Study for Myself
          </span>
        </div>

        <div className="hidden md:flex items-center gap-4 text-xs text-slate-400">
          <span>Quản trị viên: {user.email}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {siteConfig.maintenanceMode ? 'Đang bảo trì' : 'Đang hoạt động'}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBackToMainSite}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Xem trang người dùng
          </button>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Đăng xuất Admin"
            className="p-2 text-slate-400 hover:text-red-400 rounded-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row max-w-[1440px] w-full mx-auto">
        {/* Thanh điều hướng bên trái */}
        <aside className="lg:w-64 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-900/50 p-4 shrink-0">
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto" aria-label="Menu quản trị">
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Vùng làm việc chính của Admin */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 min-w-0">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-28 bg-slate-900 border border-slate-800 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : (
            <>
              {section === 'system' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-xl font-bold text-white">Tổng quan toàn hệ thống</h1>
                    <p className="text-xs text-slate-400 mt-1">
                      Số liệu trực tiếp từ toàn bộ tài khoản người dùng đang hoạt động trên cơ sở dữ liệu.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Tổng tài khoản người dùng</span>
                        <Users className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-white">
                        {users.length}
                      </div>
                      <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                        {suspendedCount} tài khoản bị khóa
                      </div>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Mục tiêu kế hoạch đã tạo</span>
                        <CheckCircle2 className="w-4 h-4 text-blue-400" />
                      </div>
                      <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-white">
                        {plans.length}
                      </div>
                      <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                        {plans.filter((p) => p.completed).length} đã hoàn thành
                      </div>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>To-do có ảnh bằng chứng</span>
                        <Camera className="w-4 h-4 text-amber-400" />
                      </div>
                      <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-white">
                        {todosWithImages.length}
                      </div>
                      <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                        Trên tổng {todos.length} To-do
                      </div>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Tổng thời gian tập trung</span>
                        <Clock className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-white">
                        {totalFocusMinutesAll}
                      </div>
                      <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                        phút ({(totalFocusMinutesAll / 60).toFixed(1)} giờ)
                      </div>
                    </div>
                  </div>

                  {/* Bảng tóm tắt người dùng nổi bật */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-semibold text-white">
                        Danh sách thành viên gần đây
                      </h2>
                      <button
                        type="button"
                        onClick={() => setSection('users')}
                        className="text-xs font-medium text-emerald-400 hover:underline cursor-pointer"
                      >
                        Xem & Quản lý tất cả
                      </button>
                    </div>

                    {userRows.length === 0 ? (
                      <p className="text-xs text-slate-400 py-6 text-center">
                        Chưa có tài khoản người dùng nào đăng ký vào hệ thống.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-800 text-slate-400">
                              <th className="py-2.5 pr-4 font-medium">Thành viên</th>
                              <th className="py-2.5 px-4 font-medium">Hạng & Chuỗi</th>
                              <th className="py-2.5 px-4 font-medium text-right">Mục tiêu</th>
                              <th className="py-2.5 px-4 font-medium text-right">Phút tập trung</th>
                              <th className="py-2.5 pl-4 font-medium text-right">Trạng thái</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80">
                            {userRows.slice(0, 8).map((row) => (
                              <tr key={row.profile.ownerId} className="hover:bg-slate-800/40">
                                <td className="py-3 pr-4">
                                  <div className="font-medium text-white">
                                    {row.profile.displayName}
                                  </div>
                                  <div className="text-[11px] text-slate-400 font-mono">
                                    {row.profile.ownerId.slice(0, 14)}...
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums text-slate-300">
                                  {row.streak.rank.title} ({row.streak.currentStreak} ngày)
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                                  {row.plans.filter((p) => p.completed).length}/{row.plans.length}
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                                  {row.focusMins} phút
                                </td>
                                <td className="py-3 pl-4 text-right">
                                  <span
                                    className={`text-xs font-medium ${
                                      row.status === 'suspended'
                                        ? 'text-red-400'
                                        : 'text-emerald-400'
                                    }`}
                                  >
                                    {row.status === 'suspended' ? 'Bị khóa' : 'Hoạt động'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {section === 'users' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-xl font-bold text-white">Quản lý tài khoản người dùng</h1>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Xem chi tiết hoạt động, chỉnh sửa hồ sơ hoặc tạm khóa tài khoản vi phạm.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex p-1 bg-slate-900 border border-slate-800 rounded-lg gap-1">
                        {(
                          [
                            { id: 'all', label: 'Tất cả' },
                            { id: 'active', label: 'Hoạt động' },
                            { id: 'suspended', label: 'Đang khóa' },
                          ] as const
                        ).map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setStatusFilter(f.id)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                              statusFilter === f.id
                                ? 'bg-slate-800 text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>

                      <div className="relative w-56">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Tìm tên hoặc UID..."
                          className="w-full pl-9 pr-3 py-2 text-xs bg-slate-900 border border-slate-800 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/50"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400 bg-slate-900/80">
                            <th className="py-3 px-4 font-medium">Người dùng</th>
                            <th className="py-3 px-4 font-medium">Hạng kỷ luật</th>
                            <th className="py-3 px-4 font-medium text-right">Kế hoạch</th>
                            <th className="py-3 px-4 font-medium text-right">To-do ảnh</th>
                            <th className="py-3 px-4 font-medium text-right">Phút học</th>
                            <th className="py-3 px-4 font-medium">Trạng thái</th>
                            <th className="py-3 px-4 font-medium text-right">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {filteredUsers.map((row) => (
                            <tr key={row.profile.ownerId} className="hover:bg-slate-800/40">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  {row.profile.avatarData ? (
                                    <img
                                      src={row.profile.avatarData}
                                      alt={row.profile.displayName}
                                      referrerPolicy="no-referrer"
                                      className="w-8 h-8 rounded-full object-cover shrink-0"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 rounded-full bg-slate-800 text-slate-200 font-bold flex items-center justify-center shrink-0">
                                      {row.profile.displayName.charAt(0).toUpperCase()}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="font-semibold text-white truncate max-w-[180px]">
                                      {row.profile.displayName}
                                    </div>
                                    <div className="text-[11px] text-slate-400 font-mono truncate max-w-[180px]">
                                      {row.profile.ownerId}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-200">
                                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                                  {row.streak.rank.title} ({row.streak.currentStreak}d)
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums">
                                {row.plans.filter((p) => p.completed).length}/{row.plans.length}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums">
                                {row.todos.filter((t) => t.completed).length}/{row.todos.length}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums">
                                {row.focusMins}p
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`font-medium ${
                                    row.status === 'suspended'
                                      ? 'text-red-400'
                                      : 'text-emerald-400'
                                  }`}
                                >
                                  {row.status === 'suspended' ? 'Đang khóa' : 'Hoạt động'}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openUserDetail(row.profile)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    Chi tiết
                                  </button>
                                  {row.profile.ownerId !== user.uid && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setUserModerationStatus(
                                          row.profile.ownerId,
                                          row.status === 'suspended' ? 'active' : 'suspended',
                                          row.status === 'suspended'
                                            ? ''
                                            : 'Tạm khóa bởi Quản trị viên'
                                        )
                                      }
                                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md cursor-pointer ${
                                        row.status === 'suspended'
                                          ? 'bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30'
                                          : 'bg-red-600/20 text-red-300 hover:bg-red-600/30'
                                      }`}
                                    >
                                      {row.status === 'suspended' ? (
                                        <>
                                          <Unlock className="w-3.5 h-3.5" />
                                          Mở khóa
                                        </>
                                      ) : (
                                        <>
                                          <Lock className="w-3.5 h-3.5" />
                                          Khóa
                                        </>
                                      )}
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {section === 'audit' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-xl font-bold text-white">
                      Kiểm duyệt ảnh bằng chứng & nội dung
                    </h1>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Rà soát hình ảnh bằng chứng To-do và xóa bỏ các mục không hợp lệ hoặc spam.
                    </p>
                  </div>

                  {todosWithImages.length === 0 ? (
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center text-xs text-slate-400">
                      Chưa có ảnh bằng chứng nào được nộp trên hệ thống.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {todosWithImages.map((item) => (
                        <div
                          key={item.id}
                          className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between"
                        >
                          <div className="aspect-video bg-slate-950">
                            <img
                              src={item.evidenceImage}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-4 space-y-2">
                            <p className="text-sm font-semibold text-white line-clamp-2">
                              {item.title}
                            </p>
                            <p className="text-xs text-slate-400 font-mono tabular-nums">
                              Người nộp: {userNameMap.get(item.ownerId) || item.ownerId.slice(0, 10)} ·{' '}
                              {item.focusMinutes} phút · {item.dateKey}
                            </p>
                            <div className="pt-2 flex justify-end">
                              <button
                                type="button"
                                onClick={() => adminDeleteTodo(item.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-300 bg-red-950/50 hover:bg-red-900/60 border border-red-800/70 rounded-lg cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Xóa mục này
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {section === 'controls' && (
                <div className="max-w-3xl space-y-6">
                  <div>
                    <h1 className="text-xl font-bold text-white">
                      Điều khiển trang web toàn hệ thống
                    </h1>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Mọi thay đổi ở đây áp dụng ngay lập tức cho tất cả người dùng đang truy cập trang chính.
                    </p>
                  </div>

                  <form
                    onSubmit={handleSaveSiteConfig}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5"
                  >
                    <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          Chế độ Bảo trì Hệ thống
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Khi bật, người dùng thường sẽ thấy thông báo bảo trì; chỉ Quản trị viên mới thao tác được.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={maintenanceMode}
                          onChange={(e) => setMaintenanceMode(e.target.checked)}
                          className="w-4 h-4 accent-emerald-500"
                        />
                        <span className="text-xs font-medium text-slate-200">
                          {maintenanceMode ? 'Đang BẬT' : 'Đang TẮT'}
                        </span>
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Nội dung hiển thị khi bảo trì
                      </label>
                      <input
                        type="text"
                        maxLength={240}
                        value={maintenanceMessage}
                        onChange={(e) => setMaintenanceMessage(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
                      />
                    </div>

                    <div className="pt-4 border-t border-slate-800 space-y-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-white">
                        <Megaphone className="w-4 h-4 text-amber-400" />
                        <span>Thông báo ghim toàn trang web</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div className="sm:col-span-3">
                          <input
                            type="text"
                            maxLength={240}
                            value={announcement}
                            onChange={(e) => setAnnouncement(e.target.value)}
                            placeholder="Để trống nếu không muốn hiện banner thông báo..."
                            className="w-full px-3.5 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
                          />
                        </div>
                        <div>
                          <select
                            value={announcementType}
                            onChange={(e) =>
                              setAnnouncementType(e.target.value as 'info' | 'warning')
                            }
                            className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
                          >
                            <option value="info">Thông báo thường</option>
                            <option value="warning">Cảnh báo quan trọng</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-800 flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          Cho phép khách dùng thử không cần đăng nhập
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Nếu tắt, mọi người dùng phải đăng nhập tài khoản Google mới vào được trang chính.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={allowGuestDemo}
                          onChange={(e) => setAllowGuestDemo(e.target.checked)}
                          className="w-4 h-4 accent-emerald-500"
                        />
                        <span className="text-xs font-medium text-slate-200">
                          {allowGuestDemo ? 'Cho phép' : 'Bắt buộc đăng nhập'}
                        </span>
                      </label>
                    </div>

                    {configSavedMsg && (
                      <p className="text-xs font-medium text-emerald-400">{configSavedMsg}</p>
                    )}

                    <div className="pt-2 flex justify-end">
                      <button
                        type="submit"
                        className="px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer transition-colors"
                      >
                        Lưu & Áp dụng toàn trang
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Modal chi tiết người dùng */}
      {selectedRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Chi tiết người dùng: {selectedRow.profile.displayName}
                </h2>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  UID: {selectedRow.profile.ownerId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Chỉnh sửa nhanh tên / châm ngôn */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/60 border border-slate-800 rounded-xl p-4">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Tên hiển thị</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Châm ngôn</label>
                <input
                  type="text"
                  value={editMotto}
                  onChange={(e) => setEditMotto(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded-lg text-white"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    adminUpdateUserProfile(selectedRow.profile.ownerId, {
                      displayName: editName,
                      motto: editMotto,
                    })
                  }
                  className="px-3.5 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-lg cursor-pointer"
                >
                  Cập nhật hồ sơ này
                </button>
              </div>
            </div>

            {/* Khóa / Mở khóa */}
            {selectedRow.profile.ownerId !== user.uid && (
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <label className="block text-xs font-medium text-slate-300">
                  Lý do khóa tài khoản (hiển thị cho người dùng nếu bị khóa)
                </label>
                <input
                  type="text"
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-slate-800 rounded-lg text-white"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setUserModerationStatus(
                        selectedRow.profile.ownerId,
                        selectedRow.status === 'suspended' ? 'active' : 'suspended',
                        selectedRow.status === 'suspended' ? '' : suspendReason
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                      selectedRow.status === 'suspended'
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-red-600 hover:bg-red-500 text-white'
                    }`}
                  >
                    {selectedRow.status === 'suspended' ? 'Mở khóa tài khoản' : 'Tạm khóa tài khoản'}
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      await adminDeleteUserProfile(selectedRow.profile.ownerId);
                      setSelectedUser(null);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Xóa hồ sơ
                  </button>
                </div>
              </div>
            )}

            {/* Danh sách kế hoạch của người dùng */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-300">
                Mục tiêu kế hoạch ({selectedRow.plans.length})
              </h3>
              <div className="max-h-48 overflow-y-auto space-y-1.5">
                {selectedRow.plans.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-lg text-xs"
                  >
                    <span className="truncate text-slate-200">
                      {p.completed ? '[Xong] ' : ''}
                      {p.title} ({p.dateKey})
                    </span>
                    <button
                      type="button"
                      onClick={() => adminDeletePlan(p.id)}
                      className="text-slate-400 hover:text-red-400 shrink-0 cursor-pointer"
                      aria-label="Xóa kế hoạch"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
