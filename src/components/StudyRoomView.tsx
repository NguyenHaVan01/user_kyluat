import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  Camera,
  CameraOff,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  History,
  Monitor,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import {
  DUOLINGO_REMINDER_SUGGESTIONS,
  getCurrentSessionSlot,
  getTodayKey,
  playAlertChime,
  SESSION_LABELS,
} from '../constants';
import { FocusSession, StudySessionSlot, UserProfile } from '../types';

interface StudyRoomViewProps {
  profile: UserProfile;
  initialGoalTitle?: string;
  initialMinutes?: number;
  activeTodoId?: string;
  recentSessions?: FocusSession[];
  onOpenTodoEvidence?: (todoId: string) => void;
  onUpdateProfile: (
    patch: Partial<
      Pick<
        UserProfile,
        | 'focusDefaultMinutes'
        | 'breakLimitMinutes'
        | 'customReminders'
        | 'studyBackdrop'
      >
    >
  ) => Promise<void>;
  onLogFocusSession: (input: {
    dateKey: string;
    sessionSlot: StudySessionSlot;
    minutes: number;
    overtimeBreaks: number;
    note: string;
  }) => Promise<void>;
}

export const StudyRoomView: React.FC<StudyRoomViewProps> = ({
  profile,
  initialGoalTitle,
  initialMinutes,
  activeTodoId,
  recentSessions = [],
  onOpenTodoEvidence,
  onUpdateProfile,
  onLogFocusSession,
}) => {
  // Chế độ đồng hồ: 'focus' hoặc 'break'
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [focusMinutesInput, setFocusMinutesInput] = useState(
    initialMinutes || profile.focusDefaultMinutes || 25
  );
  const [breakLimitInput, setBreakLimitInput] = useState(profile.breakLimitMinutes || 5);
  const [secondsRemaining, setSecondsRemaining] = useState(
    (initialMinutes || profile.focusDefaultMinutes || 25) * 60
  );
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedFocusSeconds, setElapsedFocusSeconds] = useState(0);
  const [breakOvertimeSeconds, setBreakOvertimeSeconds] = useState(0);
  const [overtimeCount, setOvertimeCount] = useState(0);
  const [sessionNote, setSessionNote] = useState(initialGoalTitle || '');
  const [savedNotice, setSavedNotice] = useState('');

  // Camera cá nhân (Tùy chọn)
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraMirror, setCameraMirror] = useState(true);
  const [cameraBlur, setCameraBlur] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Theo dõi màn hình / chuyển tab & thông báo kiểu Duolingo
  const [monitorScreen, setMonitorScreen] = useState(true);
  const [activeAlertMessage, setActiveAlertMessage] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [newReminderInput, setNewReminderInput] = useState('');
  const [showReminderSettings, setShowReminderSettings] = useState(false);
  const leftTabTimestampRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialMinutes) {
      setPhase('focus');
      setFocusMinutesInput(initialMinutes);
      setSecondsRemaining(initialMinutes * 60);
      setIsRunning(false);
    }
    if (initialGoalTitle) {
      setSessionNote(initialGoalTitle);
    }
  }, [initialGoalTitle, initialMinutes]);

  const pickRandomReminder = () => {
    const pool =
      profile.customReminders.length > 0
        ? profile.customReminders
        : DUOLINGO_REMINDER_SUGGESTIONS;
    return pool[Math.floor(Math.random() * pool.length)];
  };

  const triggerDisciplineAlert = (prefix: string) => {
    const msg = `${prefix} ${pickRandomReminder()}`;
    setActiveAlertMessage(msg);
    playAlertChime('break_overtime');

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification('Nhắc nhở Kỷ Luật — Study for Myself', {
          body: msg,
        });
      } catch {
        // Bỏ qua nếu môi trường iframe chặn Notification
      }
    }
  };

  // Bộ đếm thời gian chính
  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      if (phase === 'focus') {
        setElapsedFocusSeconds((prev) => prev + 1);
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            playAlertChime('focus_done');
            setActiveAlertMessage(
              'Tuyệt vời! Bạn đã hoàn thành trọn vẹn phiên tập trung. Hãy lưu lại tiến độ hoặc nghỉ giải lao ngắn.'
            );
            return 0;
          }
          return prev - 1;
        });
      } else {
        // Chế độ Giải lao: đếm ngược đến breakLimitInput, nếu hết giờ chuyển sang quá giờ & báo động
        setSecondsRemaining((prev) => {
          if (prev > 1) return prev - 1;
          if (prev === 1) {
            setOvertimeCount((c) => c + 1);
            triggerDisciplineAlert('Hết giờ giải lao!');
          }
          return 0;
        });
        setSecondsRemaining((curr) => {
          if (curr === 0) {
            setBreakOvertimeSeconds((o) => {
              const next = o + 1;
              if (next > 0 && next % 30 === 0) {
                triggerDisciplineAlert(`Quá giờ giải lao ${Math.ceil(next / 60)} phút!`);
              }
              return next;
            });
          }
          return curr;
        });
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isRunning, phase]);

  // Giám sát chuyển tab / rời màn hình phòng học
  useEffect(() => {
    if (!monitorScreen) return;
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (isRunning) {
          leftTabTimestampRef.current = Date.now();
        }
      } else if (document.visibilityState === 'visible') {
        if (leftTabTimestampRef.current && isRunning) {
          const awaySeconds = Math.round((Date.now() - leftTabTimestampRef.current) / 1000);
          leftTabTimestampRef.current = null;
          if (phase === 'focus' && awaySeconds >= 10) {
            triggerDisciplineAlert(`Bạn vừa rời màn hình học ${awaySeconds} giây.`);
          } else if (phase === 'break' && breakOvertimeSeconds > 0) {
            triggerDisciplineAlert('Bạn đã quay lại nhưng giải lao đã quá giờ!');
          }
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [monitorScreen, isRunning, phase, breakOvertimeSeconds]);

  // Cleanup camera khi rời tab phòng học
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const toggleCamera = async () => {
    setCameraError('');
    if (cameraActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraActive(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      setCameraError('Không thể bật camera. Hãy kiểm tra quyền truy cập camera của trình duyệt.');
    }
  };

  const switchPhase = (nextPhase: 'focus' | 'break') => {
    setIsRunning(false);
    setPhase(nextPhase);
    setActiveAlertMessage(null);
    setBreakOvertimeSeconds(0);
    if (nextPhase === 'focus') {
      setSecondsRemaining(focusMinutesInput * 60);
    } else {
      setSecondsRemaining(breakLimitInput * 60);
    }
  };

  const handleSaveSession = async () => {
    const mins = Math.max(1, Math.round(elapsedFocusSeconds / 60));
    await onLogFocusSession({
      dateKey: getTodayKey(),
      sessionSlot: getCurrentSessionSlot(),
      minutes: mins,
      overtimeBreaks: overtimeCount,
      note: sessionNote || 'Phiên học trong Phòng học cá nhân',
    });
    setElapsedFocusSeconds(0);
    setOvertimeCount(0);
    setSavedNotice(`Đã ghi nhận ${mins} phút tập trung vào biểu đồ thống kê!`);
    setTimeout(() => setSavedNotice(''), 4000);
  };

  const requestBrowserNotification = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
  };

  const handleAddReminder = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (profile.customReminders.includes(clean)) return;
    const updated = [clean, ...profile.customReminders].slice(0, 20);
    await onUpdateProfile({ customReminders: updated });
    setNewReminderInput('');
  };

  const handleRemoveReminder = async (idx: number) => {
    const updated = profile.customReminders.filter((_, i) => i !== idx);
    await onUpdateProfile({ customReminders: updated });
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Cảnh báo kiểu Duolingo khi quá giờ giải lao hoặc rời tab */}
      {activeAlertMessage && (
        <div
          role="alert"
          className="bg-red-600 text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <BellRing className="w-6 h-6 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">Nhắc nhở Kỷ Luật Cá Nhân</p>
              <p className="text-sm text-red-50 mt-0.5">{activeAlertMessage}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                switchPhase('focus');
                setIsRunning(true);
              }}
              className="px-4 py-2 text-xs font-semibold bg-white text-red-700 hover:bg-red-50 rounded-lg cursor-pointer transition-colors whitespace-nowrap"
            >
              Quay lại học ngay
            </button>
            <button
              type="button"
              onClick={() => setActiveAlertMessage(null)}
              className="px-3 py-2 text-xs font-medium text-red-100 hover:text-white cursor-pointer"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}

      {/* Không gian Phòng Học Chính với hình nền cá nhân */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[460px]">
        <img
          src={profile.studyBackdrop}
          alt="Không gian phòng học cá nhân"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/70 to-slate-950/50" />

        <div className="relative z-10 p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Cột Trái: Đồng hồ Hẹn giờ & Mục tiêu */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-6 bg-slate-950/55 backdrop-blur-md border border-white/15 rounded-xl p-6 text-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 bg-white/10 rounded-lg">
                <button
                  type="button"
                  onClick={() => switchPhase('focus')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    phase === 'focus'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  Tập trung
                </button>
                <button
                  type="button"
                  onClick={() => switchPhase('break')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    phase === 'break'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  Giải lao (tối đa {breakLimitInput}p)
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-300 font-mono tabular-nums">
                <span>Đã học: {Math.floor(elapsedFocusSeconds / 60)} phút</span>
                {breakOvertimeSeconds > 0 && (
                  <span className="text-red-300 font-semibold">
                    Quá giờ nghỉ: +{formatTimer(breakOvertimeSeconds)}
                  </span>
                )}
              </div>
            </div>

            {/* Đồng hồ trung tâm */}
            <div className="py-4 text-center space-y-3">
              <div className="text-6xl sm:text-7xl font-bold tracking-tight font-mono tabular-nums text-white">
                {phase === 'break' && breakOvertimeSeconds > 0
                  ? `+${formatTimer(breakOvertimeSeconds)}`
                  : formatTimer(secondsRemaining)}
              </div>
              <p className="text-xs text-slate-300">
                {phase === 'focus'
                  ? 'Giữ màn hình tại đây. Rời tab quá 10 giây sẽ kích hoạt nhắc nhở.'
                  : breakOvertimeSeconds > 0
                    ? 'Bạn đang nghỉ quá thời gian cho phép! Hãy quay lại học.'
                    : 'Đang giải lao trong giới hạn kỷ luật.'}
              </p>

              {/* Nút điều khiển chính */}
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsRunning((r) => !r)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-lg bg-white text-slate-950 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isRunning ? 'Tạm dừng' : 'Bắt đầu'}
                </button>

                <button
                  type="button"
                  onClick={() => switchPhase(phase)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Đặt lại
                </button>

                <button
                  type="button"
                  disabled={elapsedFocusSeconds < 30}
                  onClick={handleSaveSession}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Lưu vào biểu đồ
                </button>

                {activeTodoId && onOpenTodoEvidence && (
                  <button
                    type="button"
                    onClick={() => onOpenTodoEvidence(activeTodoId)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    Nộp ảnh bằng chứng ngay
                  </button>
                )}
              </div>
              {savedNotice && (
                <p className="text-xs font-medium text-emerald-300 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  {savedNotice}
                </p>
              )}
            </div>

            {/* Cài đặt nhanh thời lượng & ghi chú phiên */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-4 border-t border-white/15">
              <div className="sm:col-span-3">
                <label className="block text-[11px] text-slate-300 mb-1">Học (phút)</label>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={focusMinutesInput}
                  onChange={(e) => {
                    const val = Math.max(5, Math.min(240, Number(e.target.value) || 25));
                    setFocusMinutesInput(val);
                    if (phase === 'focus' && !isRunning) setSecondsRemaining(val * 60);
                  }}
                  className="w-full px-3 py-1.5 text-xs bg-white/10 border border-white/20 rounded-lg text-white font-mono tabular-nums"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-[11px] text-slate-300 mb-1">Nghỉ tối đa (phút)</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={breakLimitInput}
                  onChange={(e) => {
                    const val = Math.max(1, Math.min(60, Number(e.target.value) || 5));
                    setBreakLimitInput(val);
                    onUpdateProfile({ breakLimitMinutes: val });
                    if (phase === 'break' && !isRunning) setSecondsRemaining(val * 60);
                  }}
                  className="w-full px-3 py-1.5 text-xs bg-white/10 border border-white/20 rounded-lg text-white font-mono tabular-nums"
                />
              </div>

              <div className="sm:col-span-6">
                <label className="block text-[11px] text-slate-300 mb-1">
                  Nội dung đang học trong phiên này
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={sessionNote}
                  onChange={(e) => setSessionNote(e.target.value)}
                  placeholder="Ví dụ: Ôn tập chương 4 Giải tích..."
                  className="w-full px-3 py-1.5 text-xs bg-white/10 border border-white/20 rounded-lg text-white placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          {/* Cột Phải: Camera gương kỷ luật + Giám sát màn hình */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4 bg-slate-950/55 backdrop-blur-md border border-white/15 rounded-xl p-5 text-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-slate-300" />
                <span className="text-sm font-semibold">Camera & Giám sát</span>
              </div>

              <button
                type="button"
                onClick={toggleCamera}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  cameraActive
                    ? 'bg-red-500/85 hover:bg-red-600 text-white'
                    : 'bg-white/15 hover:bg-white/25 text-white'
                }`}
              >
                {cameraActive ? <CameraOff className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
                {cameraActive ? 'Tắt Camera' : 'Bật Camera'}
              </button>
            </div>

            <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-white/15 bg-slate-950/80 flex items-center justify-center">
              {cameraActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${cameraMirror ? 'scale-x-[-1]' : ''} ${
                    cameraBlur ? 'blur-md' : ''
                  }`}
                />
              ) : (
                <div className="text-center px-4">
                  <Camera className="w-7 h-7 text-slate-400 mx-auto mb-2" />
                  <p className="text-xs text-slate-300">
                    Camera đang tắt. Bạn có thể bật gương soi kỷ luật hoặc học không cần camera.
                  </p>
                </div>
              )}
            </div>

            {cameraError && <p className="text-xs text-red-300">{cameraError}</p>}

            <div className="space-y-2.5 text-xs">
              {cameraActive && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCameraMirror((m) => !m)}
                    className="px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
                  >
                    {cameraMirror ? 'Tắt lật gương' : 'Lật gương'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCameraBlur((b) => !b)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
                  >
                    {cameraBlur ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {cameraBlur ? 'Rõ nét' : 'Làm mờ nhẹ'}
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/15">
                <label className="inline-flex items-center gap-2 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={monitorScreen}
                    onChange={(e) => setMonitorScreen(e.target.checked)}
                    className="rounded border-white/30"
                  />
                  <Monitor className="w-3.5 h-3.5 text-slate-300" />
                  Giám sát rời tab & quá giờ nghỉ
                </label>

                {notifPermission !== 'granted' && (
                  <button
                    type="button"
                    onClick={requestBrowserNotification}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300 hover:text-amber-200 underline cursor-pointer"
                  >
                    <Bell className="w-3 h-3" />
                    Bật thông báo hệ thống
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hàng dưới: Thu gọn cài đặt câu nhắc cho thoáng + Lịch sử phiên tập trung */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Câu nhắc kỷ luật kiểu Duolingo ({profile.customReminders.length} câu đang bật)
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Thu gọn mặc định để không gian học tập trung tối đa; bấm mở khi cần chỉnh sửa câu nhắc.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => triggerDisciplineAlert('Thử nghiệm thông báo:')}
              className="px-3.5 py-2 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer whitespace-nowrap"
            >
              Thử chuông báo
            </button>
            <button
              type="button"
              onClick={() => setShowReminderSettings((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer whitespace-nowrap"
            >
              {showReminderSettings ? (
                <>
                  <ChevronUp className="w-4 h-4" />
                  Thu gọn
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4" />
                  Tùy chỉnh câu nhắc
                </>
              )}
            </button>
          </div>
        </div>

        {showReminderSettings && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800">
            {/* Cột trái: Tự nhập & bộ câu đang kích hoạt */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={200}
                  value={newReminderInput}
                  onChange={(e) => setNewReminderInput(e.target.value)}
                  placeholder="Nhập câu nhắc nhở riêng của bạn..."
                  className="flex-1 px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => handleAddReminder(newReminderInput)}
                  className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm câu nhắc
                </button>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Bộ câu nhắc đang dùng ({profile.customReminders.length}/20):
                </p>
                <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                  {profile.customReminders.map((msg, idx) => (
                    <div
                      key={`${msg}-${idx}`}
                      className="flex items-start justify-between gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-700 dark:text-slate-200"
                    >
                      <span>{msg}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveReminder(idx)}
                        aria-label="Xóa câu nhắc"
                        className="text-slate-400 hover:text-red-500 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Cột phải: Kho gợi ý kiểu Duolingo */}
            <div className="lg:col-span-6 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Gợi ý nhắc nhở kiểu Duolingo (bấm để thêm nhanh):</span>
              </div>
              <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                {DUOLINGO_REMINDER_SUGGESTIONS.map((suggestion) => {
                  const alreadyAdded = profile.customReminders.includes(suggestion);
                  return (
                    <button
                      key={suggestion}
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() => handleAddReminder(suggestion)}
                      className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs transition-colors flex items-center justify-between gap-2 bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 disabled:opacity-50 cursor-pointer"
                    >
                      <span className="text-slate-700 dark:text-slate-300">{suggestion}</span>
                      <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                        {alreadyAdded ? 'Đã thêm' : '+ Thêm'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Lịch sử các phiên tập trung đã lưu */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Lịch sử phiên tập trung gần đây
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {recentSessions.length} phiên đã ghi nhận
          </span>
        </div>

        {recentSessions.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
            Chưa có phiên tập trung nào được lưu. Khi học được từ 1 phút trở lên, bấm "Lưu vào biểu đồ" để ghi lại nhật ký tại đây.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {recentSessions.slice(0, 6).map((s) => (
              <div
                key={s.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                    {s.note || 'Phiên học tập trung'}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {s.dateKey} · {SESSION_LABELS[s.sessionSlot] || s.sessionSlot}
                    {s.overtimeBreaks > 0 ? ` · Quá giờ nghỉ ${s.overtimeBreaks} lần` : ''}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                  +{s.minutes} phút
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
