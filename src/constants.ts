import { DisciplinePlan, EvidenceTodo, SiteConfig, StudySessionSlot } from './types';

export const ADMIN_EMAIL = '6751071089@st.utc2.edu.vn';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  maintenanceMode: false,
  maintenanceMessage:
    'Hệ thống đang bảo trì nâng cấp tính năng kỷ luật. Vui lòng quay lại sau ít phút.',
  announcement: '',
  announcementType: 'info',
  allowGuestDemo: true,
  updatedBy: '',
};

export interface BackdropPreset {
  id: string;
  label: string;
  src: string;
}

export const STUDY_BACKDROP_PRESETS: BackdropPreset[] = [
  {
    id: 'night_rain',
    label: 'Đêm mưa bên cửa sổ',
    src: '/src/assets/images/study_room_night_rain_1796045127893.jpg',
  },
  {
    id: 'morning_sun',
    label: 'Nắng sớm tối giản',
    src: '/src/assets/images/study_room_morning_sun_1796045128390.jpg',
  },
  {
    id: 'library',
    label: 'Thư viện yên tĩnh',
    src: '/src/assets/images/study_room_library_1796045128196.jpg',
  },
];

export const DUOLINGO_REMINDER_SUGGESTIONS: string[] = [
  'Cú Kỷ Luật đang nhìn bạn đấy! Hết giờ giải lao rồi, quay lại bàn học ngay!',
  'Bạn định để chuỗi kỷ luật đứt gãy chỉ vì 5 phút lướt mạng sao?',
  'Giải lao hơi lâu rồi nhé! Mục tiêu hôm nay không tự hoàn thành đâu.',
  'Này bạn ơi, phiên bản tương lai của bạn đang đợi bạn bấm nút Tiếp tục đấy!',
  'Nhắc nhẹ: Đứng dậy vươn vai xong rồi thì ngồi vào bàn ngay nào!',
  'Đừng để công sức đầu buổi trôi mất. Tập trung thêm một chặng nữa thôi!',
  'Kỷ luật là làm điều cần làm ngay cả khi không có hứng. Bắt đầu lại ngay!',
  'Hết giờ nghỉ! Uống một ngụm nước rồi chiến tiếp mục tiêu đang chờ nào.',
  'Cảnh báo đỏ: Thời gian giải lao đang âm thầm ăn mòn tiến độ tuần này của bạn!',
  'Bạn đã hứa với chính mình hôm nay sẽ xong việc mà, đừng thất hứa nhé!',
];

export const MISSING_EVIDENCE_WARNINGS: string[] = [
  'Chưa có ảnh bằng chứng! Cú Kỷ Luật không chấp nhận đánh dấu hoàn thành suông đâu nhé.',
  'Khoan đã! Bạn quên tải hoặc chụp ảnh kết quả làm bằng chứng cho mục To-do này rồi.',
  'Kỷ luật thật sự bắt đầu từ sự trung thực — hãy nộp 1 tấm ảnh bằng chứng trước khi hoàn thành!',
  'Chưa thấy ảnh bằng chứng đâu cả! Chụp nhanh thành quả hoặc vở ghi của bạn để xác nhận nhé.',
];

export const DEFAULT_YOUTUBE_PRESETS: string[] = [
  'Lofi Chill Tập Trung Học Bài :: https://www.youtube.com/watch?v=jfKfPfyJRdk',
  'Tiếng Mưa Rơi & Piano Nhẹ Nhàng :: https://www.youtube.com/watch?v=q76bMs-NwRk',
  'Nhạc Không Lời Deep Focus :: https://www.youtube.com/watch?v=WPni755-Krg',
];

export const SESSION_LABELS: Record<string, string> = {
  morning: 'Buổi sáng',
  afternoon: 'Buổi chiều',
  evening: 'Buổi tối',
  all: 'Cả ngày',
};

export const MODE_LABELS: Record<string, string> = {
  week: 'Kế hoạch Tuần',
  day: 'Kế hoạch Ngày',
  session: 'Kế hoạch Buổi',
};

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentSessionSlot(date = new Date()): StudySessionSlot {
  const h = date.getHours();
  if (h < 12) return 'morning';
  if (h < 18) return 'afternoon';
  return 'evening';
}

export function addDaysToDateKey(dateKey: string, offsetDays: number): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return getTodayKey(d);
  }
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  d.setDate(d.getDate() + offsetDays);
  return getTodayKey(d);
}

export function getLastNDays(
  count: number
): { key: string; shortLabel: string; compactLabel: string; fullLabel: string }[] {
  const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const result: { key: string; shortLabel: string; compactLabel: string; fullLabel: string }[] = [];
  const today = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getTodayKey(d);
    const shortLabel = `${dayNames[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
    const compactLabel = `${d.getDate()}/${d.getMonth() + 1}`;
    const fullLabel = `${dayNames[d.getDay()]}, ngày ${d.getDate()} tháng ${d.getMonth() + 1}`;
    result.push({ key, shortLabel, compactLabel, fullLabel });
  }
  return result;
}

export function getLast7Days(): { key: string; shortLabel: string; fullLabel: string }[] {
  return getLastNDays(7);
}

export function parseYoutubePreset(entry: string): { title: string; url: string } {
  const parts = entry.split('::');
  if (parts.length >= 2) {
    return { title: parts[0].trim(), url: parts.slice(1).join('::').trim() };
  }
  return { title: 'Nhạc YouTube cá nhân', url: entry.trim() };
}

export function extractYouTubeEmbedUrl(inputUrl: string): string | null {
  const trimmed = inputUrl.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '');
    const listId = url.searchParams.get('list');
    if (listId && /^[a-zA-Z0-9_-]+$/.test(listId)) {
      const videoId = url.searchParams.get('v');
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return `https://www.youtube.com/embed/${videoId}?list=${listId}&rel=0`;
      }
      return `https://www.youtube.com/embed/videoseries?list=${listId}&rel=0`;
    }
    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return `https://www.youtube.com/embed/${id}?rel=0`;
      }
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      if (url.pathname.startsWith('/embed/')) {
        const id = url.pathname.split('/embed/')[1]?.split('/')[0];
        if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
          return `https://www.youtube.com/embed/${id}?rel=0`;
        }
      }
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return `https://www.youtube.com/embed/${v}?rel=0`;
      }
      if (url.pathname.startsWith('/live/')) {
        const id = url.pathname.split('/live/')[1]?.split('/')[0];
        if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
          return `https://www.youtube.com/embed/${id}?rel=0`;
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function compressImageToDataUrl(
  source: File | HTMLVideoElement,
  maxDimension = 960,
  maxBytes = 240000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const processCanvas = (width: number, height: number, drawFn: (ctx: CanvasRenderingContext2D) => void) => {
      const scale = Math.min(1, maxDimension / Math.max(width, height));
      const targetW = Math.max(1, Math.round(width * scale));
      const targetH = Math.max(1, Math.round(height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Trình duyệt không hỗ trợ xử lý ảnh.'));
        return;
      }
      drawFn(ctx);
      let quality = 0.78;
      let dataUrl = canvas.toDataURL('image/jpeg', quality);
      while (dataUrl.length > maxBytes && quality > 0.25) {
        quality -= 0.12;
        dataUrl = canvas.toDataURL('image/jpeg', quality);
      }
      if (dataUrl.length > maxBytes) {
        // Giảm thêm kích thước nếu ảnh quá chi tiết
        const smaller = document.createElement('canvas');
        smaller.width = Math.round(targetW * 0.65);
        smaller.height = Math.round(targetH * 0.65);
        const sCtx = smaller.getContext('2d');
        if (sCtx) {
          sCtx.drawImage(canvas, 0, 0, smaller.width, smaller.height);
          dataUrl = smaller.toDataURL('image/jpeg', 0.65);
        }
      }
      resolve(dataUrl);
    };

    if (source instanceof HTMLVideoElement) {
      const vw = source.videoWidth || 640;
      const vh = source.videoHeight || 480;
      processCanvas(vw, vh, (ctx) => ctx.drawImage(source, 0, 0, Math.round(vw * Math.min(1, maxDimension / Math.max(vw, vh))), Math.round(vh * Math.min(1, maxDimension / Math.max(vw, vh)))));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp ảnh không hợp lệ.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const tw = Math.max(1, Math.round(img.width * scale));
        const th = Math.max(1, Math.round(img.height * scale));
        processCanvas(img.width, img.height, (ctx) => ctx.drawImage(img, 0, 0, tw, th));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(source);
  });
}

export function playAlertChime(kind: 'focus_done' | 'break_overtime' | 'reminder'): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes =
      kind === 'focus_done'
        ? [523.25, 659.25, 783.99]
        : kind === 'break_overtime'
          ? [440, 392, 440, 392]
          : [587.33, 783.99];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'break_overtime' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.26);
    });
  } catch {
    // Bỏ qua nếu trình duyệt chặn tự động phát âm thanh
  }
}

export interface DisciplineRankTier {
  level: number;
  title: string;
  minDays: number;
  description: string;
  accentClass: string;
}

export const DISCIPLINE_RANKS: DisciplineRankTier[] = [
  {
    level: 1,
    title: 'Khởi Hành',
    minDays: 0,
    description: 'Hoàn thành 100% mục tiêu trong ngày để bắt đầu chuỗi kỷ luật.',
    accentClass: 'text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800',
  },
  {
    level: 2,
    title: 'Bền Bỉ',
    minDays: 1,
    description: 'Đã giữ trọn cam kết 1–2 ngày liên tiếp.',
    accentClass: 'text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50',
  },
  {
    level: 3,
    title: 'Tập Trung',
    minDays: 3,
    description: '3 ngày liên tiếp không bỏ sót mục tiêu nào.',
    accentClass: 'text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/50',
  },
  {
    level: 4,
    title: 'Kiên Định',
    minDays: 7,
    description: 'Trọn vẹn 1 tuần kỷ luật hoàn hảo.',
    accentClass: 'text-indigo-800 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50',
  },
  {
    level: 5,
    title: 'Bản Lĩnh',
    minDays: 14,
    description: '2 tuần liên tiếp làm chủ thời gian và hành động.',
    accentClass: 'text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50',
  },
  {
    level: 6,
    title: 'Bậc Thầy Tự Chủ',
    minDays: 30,
    description: 'Từ 30 ngày trở lên giữ kỷ luật tuyệt đối.',
    accentClass: 'text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/50',
  },
];

export interface DisciplineStreakStats {
  currentStreak: number;
  bestStreak: number;
  perfectDaysTotal: number;
  todayComplete: boolean;
  todayDone: number;
  todayTotal: number;
  rank: DisciplineRankTier;
  nextRank: DisciplineRankTier | null;
}

export function calculateDisciplineStreak(
  plans: DisciplinePlan[],
  todos: EvidenceTodo[],
  referenceDate = new Date()
): DisciplineStreakStats {
  const byDay = new Map<string, { total: number; done: number }>();

  for (const p of plans) {
    if (!p.dateKey) continue;
    const entry = byDay.get(p.dateKey) || { total: 0, done: 0 };
    entry.total += 1;
    if (p.completed) entry.done += 1;
    byDay.set(p.dateKey, entry);
  }

  for (const t of todos) {
    if (!t.dateKey) continue;
    const entry = byDay.get(t.dateKey) || { total: 0, done: 0 };
    entry.total += 1;
    if (t.completed) entry.done += 1;
    byDay.set(t.dateKey, entry);
  }

  const isPerfect = (key: string) => {
    const entry = byDay.get(key);
    return Boolean(entry && entry.total > 0 && entry.done === entry.total);
  };

  const todayKey = getTodayKey(referenceDate);
  const todayStats = byDay.get(todayKey) || { total: 0, done: 0 };
  const todayComplete = todayStats.total > 0 && todayStats.done === todayStats.total;

  // Tính chuỗi liên tiếp hiện tại
  let currentStreak = 0;
  const cursor = new Date(referenceDate);
  if (todayComplete) {
    while (isPerfect(getTodayKey(cursor))) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
  } else {
    // Nếu hôm nay chưa xong hết mục tiêu, giữ chuỗi tính đến hết hôm qua nếu hôm qua hoàn hảo
    cursor.setDate(cursor.getDate() - 1);
    while (isPerfect(getTodayKey(cursor))) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  // Tính kỷ lục chuỗi dài nhất & tổng số ngày hoàn hảo
  const sortedPerfectKeys = Array.from(byDay.entries())
    .filter(([, v]) => v.total > 0 && v.done === v.total)
    .map(([k]) => k)
    .sort();

  const perfectDaysTotal = sortedPerfectKeys.length;
  let bestStreak = 0;
  let run = 0;
  let prevTime: number | null = null;

  for (const key of sortedPerfectKeys) {
    const [y, m, d] = key.split('-').map(Number);
    const utcDay = Date.UTC(y, m - 1, d);
    if (prevTime !== null && utcDay - prevTime === 86400000) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevTime = utcDay;
  }

  if (currentStreak > bestStreak) bestStreak = currentStreak;

  let rank = DISCIPLINE_RANKS[0];
  for (const tier of DISCIPLINE_RANKS) {
    if (currentStreak >= tier.minDays) {
      rank = tier;
    }
  }
  const nextRank =
    DISCIPLINE_RANKS.find((tier) => tier.minDays > currentStreak) || null;

  return {
    currentStreak,
    bestStreak,
    perfectDaysTotal,
    todayComplete,
    todayDone: todayStats.done,
    todayTotal: todayStats.total,
    rank,
    nextRank,
  };
}

export type AchievementCategory = 'focus' | 'todos';

export interface MonthlyAchievement {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  target: number;
  unitLabel: string;
  current: number;
  progressPercent: number;
  unlocked: boolean;
  tierLabel: string;
  accentClass: string;
}

export interface MonthlyAchievementSummary {
  monthKey: string;
  monthLabel: string;
  focusMinutes: number;
  focusHours: number;
  completedTodos: number;
  unlockedCount: number;
  totalCount: number;
  achievements: MonthlyAchievement[];
}

export function calculateMonthlyAchievements(
  plans: DisciplinePlan[],
  todos: EvidenceTodo[],
  focusSessions: { dateKey: string; minutes: number }[],
  referenceDate = new Date()
): MonthlyAchievementSummary {
  const monthKey = getTodayKey(referenceDate).slice(0, 7);
  const [year, month] = monthKey.split('-');
  const monthLabel = `Tháng ${Number(month)}/${year}`;

  const sessionMins = focusSessions
    .filter((s) => s.dateKey && s.dateKey.startsWith(monthKey))
    .reduce((sum, s) => sum + s.minutes, 0);
  const planMins = plans
    .filter((p) => p.completed && p.dateKey && p.dateKey.startsWith(monthKey))
    .reduce((sum, p) => sum + p.targetMinutes, 0);
  const todoMins = todos
    .filter((t) => t.completed && t.dateKey && t.dateKey.startsWith(monthKey))
    .reduce((sum, t) => sum + t.focusMinutes, 0);

  const focusMinutes = sessionMins + planMins + todoMins;
  const focusHours = Math.round((focusMinutes / 60) * 10) / 10;

  const completedTodos = todos.filter(
    (t) => t.completed && t.dateKey && t.dateKey.startsWith(monthKey)
  ).length;

  const defs: Array<{
    id: string;
    title: string;
    description: string;
    category: AchievementCategory;
    target: number;
    unitLabel: string;
    tierLabel: string;
    accentClass: string;
  }> = [
    {
      id: 'focus_5h',
      title: 'Khởi Động Tập Trung',
      description: 'Tích lũy 5 giờ tập trung trong tháng',
      category: 'focus',
      target: 5,
      unitLabel: 'giờ',
      tierLabel: 'Cấp 1',
      accentClass:
        'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300',
    },
    {
      id: 'focus_15h',
      title: 'Đà Học Bền Bỉ',
      description: 'Tích lũy 15 giờ tập trung trong tháng',
      category: 'focus',
      target: 15,
      unitLabel: 'giờ',
      tierLabel: 'Cấp 2',
      accentClass:
        'bg-blue-50/70 dark:bg-blue-950/35 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300',
    },
    {
      id: 'focus_30h',
      title: 'Chiến Binh Phòng Học',
      description: 'Tích lũy 30 giờ tập trung trong tháng',
      category: 'focus',
      target: 30,
      unitLabel: 'giờ',
      tierLabel: 'Cấp 3',
      accentClass:
        'bg-indigo-50/70 dark:bg-indigo-950/35 border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300',
    },
    {
      id: 'focus_60h',
      title: 'Bậc Thầy Tập Trung Sâu',
      description: 'Tích lũy 60 giờ tập trung trong tháng',
      category: 'focus',
      target: 60,
      unitLabel: 'giờ',
      tierLabel: 'Cấp 4',
      accentClass:
        'bg-amber-50/80 dark:bg-amber-950/35 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300',
    },
    {
      id: 'todo_5',
      title: 'Người Giữ Cam Kết',
      description: 'Hoàn thành 5 To-do có ảnh bằng chứng trong tháng',
      category: 'todos',
      target: 5,
      unitLabel: 'To-do',
      tierLabel: 'Cấp 1',
      accentClass:
        'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300',
    },
    {
      id: 'todo_15',
      title: 'Thực Chiến Kỷ Luật',
      description: 'Hoàn thành 15 To-do có ảnh bằng chứng trong tháng',
      category: 'todos',
      target: 15,
      unitLabel: 'To-do',
      tierLabel: 'Cấp 2',
      accentClass:
        'bg-blue-50/70 dark:bg-blue-950/35 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300',
    },
    {
      id: 'todo_30',
      title: 'Cỗ Máy Hoàn Thành',
      description: 'Hoàn thành 30 To-do có ảnh bằng chứng trong tháng',
      category: 'todos',
      target: 30,
      unitLabel: 'To-do',
      tierLabel: 'Cấp 3',
      accentClass:
        'bg-indigo-50/70 dark:bg-indigo-950/35 border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300',
    },
    {
      id: 'todo_50',
      title: 'Huyền Thoại Kỷ Luật Tháng',
      description: 'Hoàn thành 50 To-do có ảnh bằng chứng trong tháng',
      category: 'todos',
      target: 50,
      unitLabel: 'To-do',
      tierLabel: 'Cấp 4',
      accentClass:
        'bg-amber-50/80 dark:bg-amber-950/35 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300',
    },
  ];

  const achievements: MonthlyAchievement[] = defs.map((d) => {
    const rawCurrent = d.category === 'focus' ? focusHours : completedTodos;
    const unlocked = rawCurrent >= d.target;
    const progressPercent = Math.min(100, Math.round((rawCurrent / d.target) * 100));
    return {
      ...d,
      current: Math.min(rawCurrent, d.target),
      progressPercent,
      unlocked,
    };
  });

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return {
    monthKey,
    monthLabel,
    focusMinutes,
    focusHours,
    completedTodos,
    unlockedCount,
    totalCount: achievements.length,
    achievements,
  };
}


