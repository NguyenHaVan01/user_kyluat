import { useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  DEFAULT_SITE_CONFIG,
  DEFAULT_YOUTUBE_PRESETS,
  DUOLINGO_REMINDER_SUGGESTIONS,
  STUDY_BACKDROP_PRESETS,
  getTodayKey,
} from '../constants';
import {
  DailyReview,
  DisciplinePlan,
  EvidenceTodo,
  FocusSession,
  PlanMode,
  SessionSlot,
  SiteConfig,
  StudySessionSlot,
  ThemeMode,
  UserModeration,
  UserProfile,
} from '../types';

const LOCAL_STORAGE_KEY = 'tu_chu_local_workspace_v1';

interface LocalWorkspaceData {
  profile: UserProfile;
  plans: DisciplinePlan[];
  todos: EvidenceTodo[];
  focusSessions: FocusSession[];
  dailyReviews?: DailyReview[];
}

function buildDefaultProfile(uid: string, displayName: string, photoUrl = ''): UserProfile {
  return {
    ownerId: uid,
    displayName: (displayName || 'Người rèn luyện').slice(0, 80),
    motto: 'Kỷ luật mỗi ngày tạo nên tự do dài lâu.',
    avatarData: photoUrl.slice(0, 320000),
    studyBackdrop: STUDY_BACKDROP_PRESETS[0].src,
    focusDefaultMinutes: 25,
    breakLimitMinutes: 5,
    themeMode: 'light',
    customReminders: DUOLINGO_REMINDER_SUGGESTIONS.slice(0, 4),
    youtubePresets: DEFAULT_YOUTUBE_PRESETS,
  };
}

function buildStarterLocalWorkspace(): LocalWorkspaceData {
  const today = getTodayKey();
  return {
    profile: buildDefaultProfile('local_guest', 'Khách trải nghiệm'),
    plans: [
      {
        id: 'sample-plan-1',
        ownerId: 'local_guest',
        title: 'Đọc 20 trang sách chuyên môn không chạm điện thoại',
        mode: 'day',
        sessionSlot: 'morning',
        dateKey: today,
        targetMinutes: 30,
        completed: true,
        reminderTime: '07:30',
        note: 'Ghi chép lại 3 ý chính sau khi đọc.',
        reflectionNote: 'Đặt điện thoại ở phòng khác giúp đọc liền mạch hơn hẳn.',
      },
      {
        id: 'sample-plan-2',
        ownerId: 'local_guest',
        title: 'Hoàn thành 2 phiên học sâu trong Phòng học cá nhân',
        mode: 'session',
        sessionSlot: 'afternoon',
        dateKey: today,
        targetMinutes: 50,
        completed: false,
        reminderTime: '14:00',
        note: 'Bật hẹn giờ và tắt thông báo mạng xã hội.',
        reflectionNote: '',
      },
      {
        id: 'sample-plan-3',
        ownerId: 'local_guest',
        title: 'Tổng kết tuần & rà soát mục tiêu 5/7 ngày kỷ luật',
        mode: 'week',
        sessionSlot: 'evening',
        dateKey: today,
        targetMinutes: 40,
        completed: false,
        reminderTime: '20:30',
        note: 'Kiểm tra biểu đồ tiến độ vào cuối ngày.',
        reflectionNote: '',
      },
    ],
    todos: [
      {
        id: 'sample-todo-1',
        ownerId: 'local_guest',
        title: 'Dọn gọn bàn học và chụp ảnh góc làm việc sạch sẽ',
        focusMinutes: 15,
        dateKey: today,
        completed: false,
        evidenceImage: '',
        completedAt: '',
      },
    ],
    focusSessions: [
      {
        id: 'sample-session-1',
        ownerId: 'local_guest',
        dateKey: today,
        sessionSlot: 'morning',
        minutes: 25,
        overtimeBreaks: 0,
        note: 'Phiên khởi động buổi sáng',
      },
    ],
    dailyReviews: [],
  };
}

function readLocalWorkspace(): LocalWorkspaceData {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return buildStarterLocalWorkspace();
    const parsed = JSON.parse(raw) as LocalWorkspaceData;
    if (!parsed?.profile) return buildStarterLocalWorkspace();
    return parsed;
  } catch {
    return buildStarterLocalWorkspace();
  }
}

export function useDisciplineStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [localData, setLocalData] = useState<LocalWorkspaceData>(() => readLocalWorkspace());

  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [cloudPlans, setCloudPlans] = useState<DisciplinePlan[]>([]);
  const [cloudTodos, setCloudTodos] = useState<EvidenceTodo[]>([]);
  const [cloudSessions, setCloudSessions] = useState<FocusSession[]>([]);
  const [cloudDailyReviews, setCloudDailyReviews] = useState<DailyReview[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [moderation, setModeration] = useState<UserModeration | null>(null);

  // Lắng nghe cấu hình điều khiển toàn trang web từ Admin
  useEffect(() => {
    const unsubSite = onSnapshot(
      doc(db, 'siteConfig', 'global'),
      (snap) => {
        if (snap.exists()) {
          setSiteConfig(snap.data() as SiteConfig);
        } else {
          setSiteConfig(DEFAULT_SITE_CONFIG);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'siteConfig/global')
    );
    return () => unsubSite();
  }, []);

  // Lưu workspace cục bộ khi dùng chế độ khách
  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(localData));
      } catch {
        // Tránh tràn localStorage nếu ảnh lớn
      }
    }
  }, [localData, user]);

  // Theo dõi trạng thái đăng nhập Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setCloudProfile(null);
        setCloudPlans([]);
        setCloudTodos([]);
        setCloudSessions([]);
        setCloudDailyReviews([]);
        setModeration(null);
        setDataLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // Khởi tạo hồ sơ nếu chưa có & lắng nghe dữ liệu Firestore của riêng tài khoản
  useEffect(() => {
    if (!authReady || !user) return;
    setDataLoading(true);
    const uid = user.uid;

    let cancelled = false;
    const ensureProfile = async () => {
      const profileRef = doc(db, 'users', uid);
      try {
        const snap = await getDoc(profileRef);
        if (!snap.exists() && !cancelled) {
          const initial = buildDefaultProfile(
            uid,
            user.displayName || user.email?.split('@')[0] || 'Thành viên',
            user.photoURL || ''
          );
          await setDoc(profileRef, {
            ...initial,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    };

    ensureProfile();

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setCloudProfile(snap.data() as UserProfile);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const plansQuery = query(collection(db, 'plans'), where('ownerId', '==', uid));
    const unsubPlans = onSnapshot(
      plansQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DisciplinePlan, 'id'>),
        }));
        setCloudPlans(list);
        setDataLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'plans')
    );

    const todosQuery = query(collection(db, 'todos'), where('ownerId', '==', uid));
    const unsubTodos = onSnapshot(
      todosQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<EvidenceTodo, 'id'>),
        }));
        setCloudTodos(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'todos')
    );

    const sessionsQuery = query(collection(db, 'focusSessions'), where('ownerId', '==', uid));
    const unsubSessions = onSnapshot(
      sessionsQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FocusSession, 'id'>),
        }));
        setCloudSessions(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'focusSessions')
    );

    const reviewsQuery = query(collection(db, 'dailyReviews'), where('ownerId', '==', uid));
    const unsubReviews = onSnapshot(
      reviewsQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<DailyReview, 'id'>),
          }))
          .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
        setCloudDailyReviews(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'dailyReviews')
    );

    const unsubModeration = onSnapshot(
      doc(db, 'userModeration', uid),
      (snap) => {
        if (snap.exists()) {
          setModeration(snap.data() as UserModeration);
        } else {
          setModeration(null);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `userModeration/${uid}`)
    );

    return () => {
      cancelled = true;
      unsubProfile();
      unsubPlans();
      unsubTodos();
      unsubSessions();
      unsubReviews();
      unsubModeration();
    };
  }, [authReady, user]);

  const profile: UserProfile = user
    ? cloudProfile || buildDefaultProfile(user.uid, user.displayName || 'Thành viên', user.photoURL || '')
    : localData.profile;

  const plans = user ? cloudPlans : localData.plans;
  const todos = user ? cloudTodos : localData.todos;
  const focusSessions = user ? cloudSessions : localData.focusSessions;
  const dailyReviews = user
    ? cloudDailyReviews
    : [...(localData.dailyReviews || [])].sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  // Đồng bộ class dark trên <html>
  useEffect(() => {
    const root = document.documentElement;
    if (profile.themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [profile.themeMode]);

  const signInGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Không thể đăng nhập Google lúc này. Vui lòng thử lại.');
      }
    }
  };

  const signOutAccount = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const updateProfile = async (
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
        | 'customReminders'
        | 'youtubePresets'
      >
    >
  ) => {
    const sanitized: Record<string, unknown> = {};
    if (patch.displayName !== undefined) sanitized.displayName = patch.displayName.trim().slice(0, 80) || 'Thành viên';
    if (patch.motto !== undefined) sanitized.motto = patch.motto.trim().slice(0, 200);
    if (patch.avatarData !== undefined) sanitized.avatarData = patch.avatarData.slice(0, 320000);
    if (patch.studyBackdrop !== undefined) sanitized.studyBackdrop = patch.studyBackdrop.slice(0, 320000);
    if (patch.focusDefaultMinutes !== undefined)
      sanitized.focusDefaultMinutes = Math.min(240, Math.max(5, Math.round(patch.focusDefaultMinutes)));
    if (patch.breakLimitMinutes !== undefined)
      sanitized.breakLimitMinutes = Math.min(60, Math.max(1, Math.round(patch.breakLimitMinutes)));
    if (patch.themeMode !== undefined) sanitized.themeMode = patch.themeMode === 'dark' ? 'dark' : 'light';
    if (patch.customReminders !== undefined)
      sanitized.customReminders = patch.customReminders
        .map((r) => r.trim().slice(0, 200))
        .filter(Boolean)
        .slice(0, 20);
    if (patch.youtubePresets !== undefined)
      sanitized.youtubePresets = patch.youtubePresets
        .map((y) => y.trim().slice(0, 300))
        .filter(Boolean)
        .slice(0, 15);

    if (!user) {
      setLocalData((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...sanitized },
      }));
      return;
    }

    const ref = doc(db, 'users', user.uid);
    try {
      await updateDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const toggleTheme = async () => {
    const next: ThemeMode = profile.themeMode === 'dark' ? 'light' : 'dark';
    await updateProfile({ themeMode: next });
  };

  const addPlan = async (input: {
    title: string;
    mode: PlanMode;
    sessionSlot: SessionSlot;
    dateKey: string;
    targetMinutes: number;
    reminderTime: string;
    note: string;
    reflectionNote?: string;
  }) => {
    const clean = {
      ownerId: user ? user.uid : 'local_guest',
      title: input.title.trim().slice(0, 140),
      mode: input.mode,
      sessionSlot: input.sessionSlot,
      dateKey: input.dateKey.slice(0, 20),
      targetMinutes: Math.min(600, Math.max(1, Math.round(input.targetMinutes || 25))),
      completed: false,
      reminderTime: input.reminderTime.trim().slice(0, 10),
      note: input.note.trim().slice(0, 300),
      reflectionNote: (input.reflectionNote || '').trim().slice(0, 600),
    };
    if (!clean.title) return;

    if (!user) {
      setLocalData((prev) => ({
        ...prev,
        plans: [{ id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, ...clean }, ...prev.plans],
      }));
      return;
    }

    try {
      await addDoc(collection(db, 'plans'), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'plans');
    }
  };

  const updatePlan = async (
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
  ) => {
    const clean: {
      title: string;
      mode: PlanMode;
      sessionSlot: SessionSlot;
      dateKey: string;
      targetMinutes: number;
      reminderTime: string;
      note: string;
      reflectionNote?: string;
    } = {
      title: input.title.trim().slice(0, 140),
      mode: input.mode,
      sessionSlot: input.sessionSlot,
      dateKey: input.dateKey.slice(0, 20),
      targetMinutes: Math.min(600, Math.max(1, Math.round(input.targetMinutes || 25))),
      reminderTime: input.reminderTime.trim().slice(0, 10),
      note: input.note.trim().slice(0, 300),
    };
    if (input.reflectionNote !== undefined) {
      clean.reflectionNote = input.reflectionNote.trim().slice(0, 600);
    }
    if (!clean.title) return;

    if (!user) {
      setLocalData((prev) => ({
        ...prev,
        plans: prev.plans.map((p) => (p.id === planId ? { ...p, ...clean } : p)),
      }));
      return;
    }

    try {
      await updateDoc(doc(db, 'plans', planId), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `plans/${planId}`);
    }
  };

  const savePlanReflection = async (planId: string, reflectionNote: string) => {
    const cleanNote = reflectionNote.trim().slice(0, 600);
    if (!user) {
      setLocalData((prev) => ({
        ...prev,
        plans: prev.plans.map((p) =>
          p.id === planId ? { ...p, reflectionNote: cleanNote } : p
        ),
      }));
      return;
    }

    try {
      await updateDoc(doc(db, 'plans', planId), {
        reflectionNote: cleanNote,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `plans/${planId}`);
    }
  };

  const togglePlanComplete = async (plan: DisciplinePlan) => {
    if (!user) {
      setLocalData((prev) => ({
        ...prev,
        plans: prev.plans.map((p) => (p.id === plan.id ? { ...p, completed: !p.completed } : p)),
      }));
      return;
    }

    try {
      await updateDoc(doc(db, 'plans', plan.id), {
        completed: !plan.completed,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `plans/${plan.id}`);
    }
  };

  const deletePlan = async (planId: string) => {
    if (!user) {
      setLocalData((prev) => ({
        ...prev,
        plans: prev.plans.filter((p) => p.id !== planId),
      }));
      return;
    }

    try {
      await deleteDoc(doc(db, 'plans', planId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `plans/${planId}`);
    }
  };

  const addTodo = async (input: { title: string; focusMinutes: number; dateKey: string }) => {
    const clean = {
      ownerId: user ? user.uid : 'local_guest',
      title: input.title.trim().slice(0, 140),
      focusMinutes: Math.min(600, Math.max(0, Math.round(input.focusMinutes || 25))),
      dateKey: input.dateKey.slice(0, 20),
      completed: false,
      evidenceImage: '',
      completedAt: '',
    };
    if (!clean.title) return;

    if (!user) {
      setLocalData((prev) => ({
        ...prev,
        todos: [{ id: `todo-${Date.now()}`, ...clean }, ...prev.todos],
      }));
      return;
    }

    try {
      await addDoc(collection(db, 'todos'), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'todos');
    }
  };

  const updateTodo = async (
    todoId: string,
    input: { title: string; focusMinutes: number; dateKey: string }
  ) => {
    const clean = {
      title: input.title.trim().slice(0, 140),
      focusMinutes: Math.min(600, Math.max(0, Math.round(input.focusMinutes || 25))),
      dateKey: input.dateKey.slice(0, 20),
    };
    if (!clean.title) return;

    if (!user) {
      setLocalData((prev) => ({
        ...prev,
        todos: prev.todos.map((t) => (t.id === todoId ? { ...t, ...clean } : t)),
      }));
      return;
    }

    try {
      await updateDoc(doc(db, 'todos', todoId), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `todos/${todoId}`);
    }
  };

  const completeTodoWithEvidence = async (
    todo: EvidenceTodo,
    evidenceImage: string,
    actualFocusMinutes?: number
  ) => {
    const cleanImage = evidenceImage.slice(0, 320000);
    if (cleanImage.length < 10) {
      throw new Error('Cần có hình ảnh làm bằng chứng để hoàn thành mục To-do.');
    }
    const mins = Math.min(
      600,
      Math.max(0, Math.round(actualFocusMinutes ?? todo.focusMinutes))
    );
    const completedAt = new Date().toISOString().slice(0, 40);

    if (!user) {
      setLocalData((prev) => ({
        ...prev,
        todos: prev.todos.map((t) =>
          t.id === todo.id
            ? {
                ...t,
                completed: true,
                evidenceImage: cleanImage,
                completedAt,
                focusMinutes: mins,
              }
            : t
        ),
      }));
      return;
    }

    try {
      await updateDoc(doc(db, 'todos', todo.id), {
        completed: true,
        evidenceImage: cleanImage,
        completedAt,
        focusMinutes: mins,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `todos/${todo.id}`);
    }
  };

  const reopenTodo = async (todo: EvidenceTodo) => {
    if (!user) {
      setLocalData((prev) => ({
        ...prev,
        todos: prev.todos.map((t) =>
          t.id === todo.id ? { ...t, completed: false, completedAt: '' } : t
        ),
      }));
      return;
    }

    try {
      await updateDoc(doc(db, 'todos', todo.id), {
        completed: false,
        evidenceImage: todo.evidenceImage,
        completedAt: '',
        focusMinutes: todo.focusMinutes,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `todos/${todo.id}`);
    }
  };

  const deleteTodo = async (todoId: string) => {
    if (!user) {
      setLocalData((prev) => ({
        ...prev,
        todos: prev.todos.filter((t) => t.id !== todoId),
      }));
      return;
    }

    try {
      await deleteDoc(doc(db, 'todos', todoId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `todos/${todoId}`);
    }
  };

  const logFocusSession = async (input: {
    dateKey: string;
    sessionSlot: StudySessionSlot;
    minutes: number;
    overtimeBreaks: number;
    note: string;
  }) => {
    const clean = {
      ownerId: user ? user.uid : 'local_guest',
      dateKey: input.dateKey.slice(0, 20),
      sessionSlot: input.sessionSlot,
      minutes: Math.min(480, Math.max(1, Math.round(input.minutes))),
      overtimeBreaks: Math.min(50, Math.max(0, Math.round(input.overtimeBreaks))),
      note: input.note.trim().slice(0, 160),
    };

    if (!user) {
      setLocalData((prev) => ({
        ...prev,
        focusSessions: [{ id: `session-${Date.now()}`, ...clean }, ...prev.focusSessions],
      }));
      return;
    }

    try {
      await addDoc(collection(db, 'focusSessions'), {
        ...clean,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'focusSessions');
    }
  };

  const saveDailyReview = async (input: {
    dateKey: string;
    rating: number;
    summary: string;
    lessonLearned: string;
    tomorrowFocus: string;
  }) => {
    const cleanDate = input.dateKey.trim().slice(0, 20) || getTodayKey();
    const cleanSummary = input.summary.trim().slice(0, 800);
    if (!cleanSummary) return;

    const clean = {
      ownerId: user ? user.uid : 'local_guest',
      dateKey: cleanDate,
      rating: Math.min(5, Math.max(1, Math.round(input.rating || 4))),
      summary: cleanSummary,
      lessonLearned: input.lessonLearned.trim().slice(0, 400),
      tomorrowFocus: input.tomorrowFocus.trim().slice(0, 240),
    };

    if (!user) {
      const reviewId = `local_${cleanDate}`;
      setLocalData((prev) => {
        const list = prev.dailyReviews || [];
        const exists = list.some((r) => r.dateKey === cleanDate);
        const nextList = exists
          ? list.map((r) => (r.dateKey === cleanDate ? { ...r, ...clean } : r))
          : [{ id: reviewId, ...clean }, ...list];
        return { ...prev, dailyReviews: nextList };
      });
      return;
    }

    const reviewId = `${user.uid}_${cleanDate}`.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
    const ref = doc(db, 'dailyReviews', reviewId);
    try {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, {
          rating: clean.rating,
          summary: clean.summary,
          lessonLearned: clean.lessonLearned,
          tomorrowFocus: clean.tomorrowFocus,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `dailyReviews/${reviewId}`);
    }
  };

  const deleteDailyReview = async (reviewId: string) => {
    if (!user) {
      setLocalData((prev) => ({
        ...prev,
        dailyReviews: (prev.dailyReviews || []).filter((r) => r.id !== reviewId),
      }));
      return;
    }

    try {
      await deleteDoc(doc(db, 'dailyReviews', reviewId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `dailyReviews/${reviewId}`);
    }
  };

  return {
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
    toggleTheme,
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
  };
}
