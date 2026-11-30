import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { ADMIN_EMAIL, DEFAULT_SITE_CONFIG } from '../constants';
import {
  DisciplinePlan,
  EvidenceTodo,
  FocusSession,
  SiteConfig,
  UserModeration,
  UserProfile,
} from '../types';

export function useAdminStore(user: User | null, authReady: boolean) {
  const isAdmin = Boolean(
    user && user.email === ADMIN_EMAIL && user.emailVerified
  );

  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [plans, setPlans] = useState<DisciplinePlan[]>([]);
  const [todos, setTodos] = useState<EvidenceTodo[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [moderations, setModerations] = useState<Record<string, UserModeration>>({});
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        setUsers(snap.docs.map((d) => d.data() as UserProfile));
        setLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    const unsubPlans = onSnapshot(
      collection(db, 'plans'),
      (snap) => {
        setPlans(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<DisciplinePlan, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'plans')
    );

    const unsubTodos = onSnapshot(
      collection(db, 'todos'),
      (snap) => {
        setTodos(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<EvidenceTodo, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'todos')
    );

    const unsubSessions = onSnapshot(
      collection(db, 'focusSessions'),
      (snap) => {
        setFocusSessions(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FocusSession, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'focusSessions')
    );

    const unsubModerations = onSnapshot(
      collection(db, 'userModeration'),
      (snap) => {
        const map: Record<string, UserModeration> = {};
        snap.docs.forEach((d) => {
          map[d.id] = d.data() as UserModeration;
        });
        setModerations(map);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'userModeration')
    );

    const unsubSiteConfig = onSnapshot(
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

    return () => {
      unsubUsers();
      unsubPlans();
      unsubTodos();
      unsubSessions();
      unsubModerations();
      unsubSiteConfig();
    };
  }, [authReady, isAdmin]);

  const setUserModerationStatus = async (
    targetUserId: string,
    status: 'active' | 'suspended',
    reason: string
  ) => {
    if (!user || !isAdmin) return;
    try {
      await setDoc(doc(db, 'userModeration', targetUserId), {
        userId: targetUserId,
        status,
        reason: reason.trim().slice(0, 240),
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `userModeration/${targetUserId}`);
    }
  };

  const updateSiteConfig = async (
    patch: Partial<
      Pick<
        SiteConfig,
        'maintenanceMode' | 'maintenanceMessage' | 'announcement' | 'announcementType' | 'allowGuestDemo'
      >
    >
  ) => {
    if (!user || !isAdmin) return;
    const merged: SiteConfig = {
      ...siteConfig,
      ...patch,
      maintenanceMessage: (patch.maintenanceMessage ?? siteConfig.maintenanceMessage).slice(0, 240),
      announcement: (patch.announcement ?? siteConfig.announcement).slice(0, 240),
      updatedBy: user.uid,
    };
    try {
      await setDoc(doc(db, 'siteConfig', 'global'), {
        maintenanceMode: merged.maintenanceMode,
        maintenanceMessage: merged.maintenanceMessage,
        announcement: merged.announcement,
        announcementType: merged.announcementType,
        allowGuestDemo: merged.allowGuestDemo,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteConfig/global');
    }
  };

  const adminUpdateUserProfile = async (
    targetUserId: string,
    patch: { displayName?: string; motto?: string }
  ) => {
    if (!user || !isAdmin) return;
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.displayName !== undefined) clean.displayName = patch.displayName.trim().slice(0, 80) || 'Thành viên';
    if (patch.motto !== undefined) clean.motto = patch.motto.trim().slice(0, 200);
    try {
      await updateDoc(doc(db, 'users', targetUserId), clean);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUserId}`);
    }
  };

  const adminDeletePlan = async (planId: string) => {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'plans', planId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `plans/${planId}`);
    }
  };

  const adminDeleteTodo = async (todoId: string) => {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'todos', todoId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `todos/${todoId}`);
    }
  };

  const adminDeleteSession = async (sessionId: string) => {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'focusSessions', sessionId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `focusSessions/${sessionId}`);
    }
  };

  const adminDeleteUserProfile = async (targetUserId: string) => {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'users', targetUserId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${targetUserId}`);
    }
  };

  return {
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
    adminDeleteSession,
    adminDeleteUserProfile,
  };
}
