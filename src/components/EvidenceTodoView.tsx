import React, { useEffect, useRef, useState } from 'react';
import {
  BellRing,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  compressImageToDataUrl,
  getTodayKey,
  MISSING_EVIDENCE_WARNINGS,
  playAlertChime,
} from '../constants';
import { EvidenceTodo } from '../types';

interface EvidenceTodoViewProps {
  todos: EvidenceTodo[];
  customReminders?: string[];
  initialOpenTodoId?: string | null;
  onClearInitialOpenTodo?: () => void;
  onAddTodo: (input: { title: string; focusMinutes: number; dateKey: string }) => Promise<void>;
  onUpdateTodo: (
    todoId: string,
    input: { title: string; focusMinutes: number; dateKey: string }
  ) => Promise<void>;
  onCompleteTodo: (
    todo: EvidenceTodo,
    evidenceImage: string,
    actualFocusMinutes?: number
  ) => Promise<void>;
  onReopenTodo: (todo: EvidenceTodo) => Promise<void>;
  onDeleteTodo: (todoId: string) => Promise<void>;
  onOpenStudyWithTodo?: (todo: EvidenceTodo) => void;
}

export const EvidenceTodoView: React.FC<EvidenceTodoViewProps> = ({
  todos,
  customReminders = [],
  initialOpenTodoId,
  onClearInitialOpenTodo,
  onAddTodo,
  onUpdateTodo,
  onCompleteTodo,
  onReopenTodo,
  onDeleteTodo,
  onOpenStudyWithTodo,
}) => {
  const [title, setTitle] = useState('');
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [dateKey, setDateKey] = useState(getTodayKey());
  const [submitting, setSubmitting] = useState(false);

  // Thông báo cảnh báo khi thiếu ảnh bằng chứng (giống thông báo quá giờ giải lao)
  const [evidenceAlert, setEvidenceAlert] = useState<{
    todo: EvidenceTodo;
    message: string;
  } | null>(null);

  // Modal nộp ảnh bằng chứng
  const [targetTodo, setTargetTodo] = useState<EvidenceTodo | null>(null);
  const [previewImg, setPreviewImg] = useState('');
  const [actualMins, setActualMins] = useState(25);
  const [uploadError, setUploadError] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [savingEvidence, setSavingEvidence] = useState(false);

  // Modal sửa To-do
  const [editingTodo, setEditingTodo] = useState<EvidenceTodo | null>(null);
  const [editTodoTitle, setEditTodoTitle] = useState('');
  const [editTodoMinutes, setEditTodoMinutes] = useState(25);
  const [editTodoDate, setEditTodoDate] = useState('');
  const [savingTodoEdit, setSavingTodoEdit] = useState(false);

  // Phóng to ảnh bằng chứng
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (!initialOpenTodoId) return;
    const found = todos.find((t) => t.id === initialOpenTodoId);
    if (found) {
      openEvidenceModal(found);
      onClearInitialOpenTodo?.();
    }
  }, [initialOpenTodoId, todos]);

  const pickMissingEvidenceMessage = () => {
    const base =
      MISSING_EVIDENCE_WARNINGS[
        Math.floor(Math.random() * MISSING_EVIDENCE_WARNINGS.length)
      ];
    if (customReminders.length > 0) {
      const custom =
        customReminders[Math.floor(Math.random() * customReminders.length)];
      return `${base} (${custom})`;
    }
    return base;
  };

  const triggerMissingEvidenceNotification = (todo: EvidenceTodo) => {
    const message = pickMissingEvidenceMessage();
    setEvidenceAlert({ todo, message });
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
  };

  const openEvidenceModal = (todo: EvidenceTodo) => {
    setTargetTodo(todo);
    setPreviewImg(todo.evidenceImage || '');
    setActualMins(todo.focusMinutes);
    setUploadError('');
    setEvidenceAlert(null);
    stopCamera();
  };

  const closeEvidenceModal = () => {
    stopCamera();
    setTargetTodo(null);
    setPreviewImg('');
    setUploadError('');
  };

  const handleToggleCheckbox = async (todo: EvidenceTodo) => {
    if (todo.completed) {
      await onReopenTodo(todo);
      return;
    }
    if (!todo.evidenceImage || todo.evidenceImage.length < 10) {
      triggerMissingEvidenceNotification(todo);
      return;
    }
    await onCompleteTodo(todo, todo.evidenceImage, todo.focusMinutes);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onAddTodo({ title, focusMinutes, dateKey });
      setTitle('');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditTodoModal = (todo: EvidenceTodo) => {
    setEditingTodo(todo);
    setEditTodoTitle(todo.title);
    setEditTodoMinutes(todo.focusMinutes);
    setEditTodoDate(todo.dateKey);
  };

  const handleSaveTodoEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTodo || !editTodoTitle.trim() || savingTodoEdit) return;
    setSavingTodoEdit(true);
    try {
      await onUpdateTodo(editingTodo.id, {
        title: editTodoTitle,
        focusMinutes: editTodoMinutes,
        dateKey: editTodoDate,
      });
      setEditingTodo(null);
    } finally {
      setSavingTodoEdit(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const compressed = await compressImageToDataUrl(file, 960, 240000);
      setPreviewImg(compressed);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Không thể xử lý ảnh này.');
    }
  };

  const handleOpenCamera = async () => {
    setUploadError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      setUploadError('Không thể truy cập camera. Bạn có thể tải ảnh từ thiết bị.');
    }
  };

  const handleCapturePhoto = async () => {
    if (!videoRef.current) return;
    try {
      const dataUrl = await compressImageToDataUrl(videoRef.current, 960, 240000);
      setPreviewImg(dataUrl);
      stopCamera();
    } catch {
      setUploadError('Không thể chụp ảnh từ camera.');
    }
  };

  const handleConfirmComplete = async () => {
    if (!targetTodo) return;
    if (!previewImg) {
      const message = pickMissingEvidenceMessage();
      setUploadError(message);
      playAlertChime('break_overtime');
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('Thiếu ảnh bằng chứng — Study for Myself', {
            body: `${targetTodo.title}: ${message}`,
          });
        } catch {
          // Bỏ qua nếu trình duyệt chặn Notification
        }
      }
      return;
    }
    setSavingEvidence(true);
    setUploadError('');
    try {
      await onCompleteTodo(targetTodo, previewImg, actualMins);
      closeEvidenceModal();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Không thể lưu bằng chứng.');
    } finally {
      setSavingEvidence(false);
    }
  };

  const completedCount = todos.filter((t) => t.completed).length;

  return (
    <div className="space-y-6">
      {/* Thông báo cảnh báo khi chưa có ảnh bằng chứng */}
      {evidenceAlert && (
        <div
          role="alert"
          className="bg-red-600 text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <BellRing className="w-6 h-6 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">
                Chưa thể hoàn thành: {evidenceAlert.todo.title}
              </p>
              <p className="text-sm text-red-50 mt-0.5">{evidenceAlert.message}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openEvidenceModal(evidenceAlert.todo)}
              className="px-4 py-2 text-xs font-semibold bg-white text-red-700 hover:bg-red-50 rounded-lg cursor-pointer transition-colors whitespace-nowrap"
            >
              Nộp ảnh bằng chứng ngay
            </button>
            <button
              type="button"
              onClick={() => setEvidenceAlert(null)}
              className="px-3 py-2 text-xs font-medium text-red-100 hover:text-white cursor-pointer"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
      {/* Biểu mẫu tạo To-do */}
      <form
        onSubmit={handleCreate}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
      >
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            To-do List Kèm Ảnh Bằng Chứng
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Mỗi công việc cần ghi rõ thời gian tập trung và bắt buộc tải lên ảnh chụp bằng chứng khi đánh dấu hoàn thành
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-6">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Việc cần hoàn thành
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Giải xong đề Toán số 3 hoặc viết 500 từ luận văn"
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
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
              value={focusMinutes}
              onChange={(e) => setFocusMinutes(Number(e.target.value))}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Ngày thực hiện
            </label>
            <input
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={submitting || !title.trim()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Thêm việc
            </button>
          </div>
        </div>
      </form>

      {/* Danh sách To-do */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Danh sách kiểm chứng ({completedCount}/{todos.length} đã xác thực bằng ảnh)
          </h3>
        </div>

        {todos.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <ImageIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Chưa có công việc To-do nào
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Thêm công việc đầu tiên và chuẩn bị ảnh chụp kết quả để rèn luyện tính trung thực kỷ luật.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {todos.map((todo) => (
              <div
                key={todo.id}
                className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4 bg-slate-50/50 dark:bg-slate-800/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleCheckbox(todo)}
                      aria-label={
                        todo.completed
                          ? `Mở lại công việc ${todo.title}`
                          : `Đánh dấu hoàn thành ${todo.title}`
                      }
                      className={`mt-0.5 w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        todo.completed
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-emerald-500'
                      }`}
                    >
                      {todo.completed && <Check className="w-4 h-4" />}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold ${
                          todo.completed
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {todo.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Clock className="w-3.5 h-3.5" />
                          {todo.focusMinutes} phút
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{todo.dateKey}</span>
                        <span aria-hidden="true">·</span>
                        <span>{todo.completed ? 'Đã có bằng chứng' : 'Chờ ảnh bằng chứng'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditTodoModal(todo)}
                      aria-label={`Sửa việc ${todo.title}`}
                      className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-md transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTodo(todo.id)}
                      aria-label={`Xóa việc ${todo.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {todo.evidenceImage ? (
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxImage({ src: todo.evidenceImage, title: todo.title })
                    }
                    className="relative aspect-[16/9] w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 group cursor-pointer"
                  >
                    <img
                      src={todo.evidenceImage}
                      alt={`Ảnh bằng chứng cho ${todo.title}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 py-2 text-left">
                      <span className="text-xs font-medium text-white">
                        Bấm để xem ảnh bằng chứng phóng to
                      </span>
                    </div>
                  </button>
                ) : (
                  <div className="aspect-[16/9] w-full rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col items-center justify-center p-4 text-center">
                    <Camera className="w-6 h-6 text-slate-400 mb-1.5" />
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Cần tải ảnh hoặc chụp trực tiếp để xác nhận hoàn thành
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  {todo.completed ? (
                    <div className="flex items-center justify-between w-full gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        Đã hoàn thành
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEvidenceModal(todo)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                        >
                          Đổi ảnh
                        </button>
                        <button
                          type="button"
                          onClick={() => onReopenTodo(todo)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Mở lại
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full flex flex-wrap items-center gap-2">
                      {onOpenStudyWithTodo && (
                        <button
                          type="button"
                          onClick={() => onOpenStudyWithTodo(todo)}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          Vào Phòng học
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEvidenceModal(todo)}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        Nộp ảnh bằng chứng & Hoàn thành
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal nộp ảnh bằng chứng */}
      {targetTodo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="evidence-modal-title"
        >
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="evidence-modal-title"
                  className="text-lg font-semibold text-slate-900 dark:text-slate-100"
                >
                  Nộp bằng chứng hoàn thành
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {targetTodo.title}
                </p>
              </div>
              <button
                type="button"
                onClick={closeEvidenceModal}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                aria-label="Đóng hộp thoại"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer transition-colors">
                <Upload className="w-4 h-4" />
                Chọn ảnh từ máy
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {!cameraOpen ? (
                <button
                  type="button"
                  onClick={handleOpenCamera}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  Chụp bằng Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 rounded-lg cursor-pointer"
                >
                  Tắt Camera
                </button>
              )}
            </div>

            {cameraOpen && (
              <div className="space-y-3">
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-700">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCapturePhoto}
                  className="w-full py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer transition-colors"
                >
                  Chụp ảnh ngay
                </button>
              </div>
            )}

            {previewImg && !cameraOpen && (
              <div className="aspect-video w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                <img
                  src={previewImg}
                  alt="Xem trước ảnh bằng chứng"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Thời gian tập trung thực tế (phút)
              </label>
              <input
                type="number"
                min={0}
                max={600}
                value={actualMins}
                onChange={(e) => setActualMins(Number(e.target.value))}
                className="w-36 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            {uploadError && (
              <div
                role="alert"
                className="bg-red-600 text-white rounded-xl p-3.5 flex items-start gap-2.5 text-xs"
              >
                <BellRing className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Thiếu ảnh bằng chứng</p>
                  <p className="text-red-50 mt-0.5">{uploadError}</p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={closeEvidenceModal}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={savingEvidence}
                onClick={handleConfirmComplete}
                className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg cursor-pointer transition-colors"
              >
                {savingEvidence ? 'Đang lưu...' : 'Xác nhận hoàn thành'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox xem ảnh */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
          onClick={() => setLightboxImage(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="max-w-3xl w-full bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-800">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                Bằng chứng: {lightboxImage.title}
              </span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                aria-label="Đóng ảnh"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-slate-950 flex items-center justify-center max-h-[75vh]">
              <img
                src={lightboxImage.src}
                alt={lightboxImage.title}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
      {/* Modal sửa To-do */}
      {editingTodo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-todo-title"
        >
          <form
            onSubmit={handleSaveTodoEdit}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 id="edit-todo-title" className="text-base font-semibold text-slate-900 dark:text-white">
                Chỉnh sửa công việc To-do
              </h3>
              <button
                type="button"
                onClick={() => setEditingTodo(null)}
                aria-label="Đóng"
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Việc cần hoàn thành
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={editTodoTitle}
                onChange={(e) => setEditTodoTitle(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Phút tập trung
                </label>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={editTodoMinutes}
                  onChange={(e) => setEditTodoMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Ngày thực hiện
                </label>
                <input
                  type="date"
                  value={editTodoDate}
                  onChange={(e) => setEditTodoDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingTodo(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingTodoEdit || !editTodoTitle.trim()}
                className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 rounded-lg cursor-pointer"
              >
                {savingTodoEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
