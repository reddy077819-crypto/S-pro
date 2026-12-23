import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import type { BookmarkItem, StudentProfile, StudyTask } from '../types';

const SAFE_ID_RE = /^[a-zA-Z0-9_-]+$/;

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (cleaned.length > 0 && SAFE_ID_RE.test(cleaned)) return cleaned;
  return `${fallbackPrefix}-${Date.now()}`;
}

function clampString(val: string, maxLen: number, fallback = ''): string {
  const trimmed = (val ?? '').trim();
  const safe = trimmed.length > 0 ? trimmed : fallback;
  return safe.slice(0, maxLen);
}

function clampInt(val: number, min: number, max: number): number {
  const rounded = Math.round(Number(val) || 0);
  return Math.min(max, Math.max(min, rounded));
}

export interface RemoteUserData {
  profile: Partial<StudentProfile>;
  dailyMinutesDone: number;
  tasks: StudyTask[];
  bookmarks: BookmarkItem[];
}

export async function loadOrCreateUserData(
  user: User,
  defaults: {
    profile: StudentProfile;
    dailyMinutesDone: number;
    tasks: StudyTask[];
    bookmarks: BookmarkItem[];
  }
): Promise<RemoteUserData> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let profileSnap;
  try {
    profileSnap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  let remoteProfile: Partial<StudentProfile>;
  let remoteDailyMinutes = defaults.dailyMinutesDone;

  if (!profileSnap.exists()) {
    const newProfilePayload = {
      uid: user.uid,
      email: clampString(user.email ?? '', 254, 'student@ait-tumkur.edu.in'),
      displayName: clampString(user.displayName ?? defaults.profile.name, 120, 'AIT Student'),
      photoURL: clampString(user.photoURL ?? '', 1024, ''),
      semester: clampString(defaults.profile.semester, 40, '5th Sem'),
      branch: clampString(defaults.profile.branch, 40, 'ISE'),
      college: clampString('Akshaya Institute of Technology, Tumkur', 120),
      dailyGoalMinutes: clampInt(defaults.profile.dailyGoalMinutes, 15, 360),
      streakDays: clampInt(defaults.profile.streakDays, 0, 3650),
      xp: clampInt(defaults.profile.xp, 0, 1000000),
      dailyMinutesDone: clampInt(defaults.dailyMinutesDone, 0, 1440),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(userRef, newProfilePayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userPath);
    }

    remoteProfile = {
      name: newProfilePayload.displayName,
      semester: newProfilePayload.semester,
      branch: newProfilePayload.branch,
      college: newProfilePayload.college,
      dailyGoalMinutes: newProfilePayload.dailyGoalMinutes,
      streakDays: newProfilePayload.streakDays,
      xp: newProfilePayload.xp,
      avatarUrl: newProfilePayload.photoURL || defaults.profile.avatarUrl,
    };
  } else {
    const data = profileSnap.data();
    remoteProfile = {
      name: typeof data.displayName === 'string' ? data.displayName : user.displayName ?? defaults.profile.name,
      semester: typeof data.semester === 'string' ? data.semester : defaults.profile.semester,
      branch: typeof data.branch === 'string' ? data.branch : defaults.profile.branch,
      college: typeof data.college === 'string' ? data.college : 'Akshaya Institute of Technology, Tumkur',
      dailyGoalMinutes:
        typeof data.dailyGoalMinutes === 'number'
          ? data.dailyGoalMinutes
          : defaults.profile.dailyGoalMinutes,
      streakDays: typeof data.streakDays === 'number' ? data.streakDays : defaults.profile.streakDays,
      xp: typeof data.xp === 'number' ? data.xp : defaults.profile.xp,
      avatarUrl:
        typeof data.photoURL === 'string' && data.photoURL.length > 0
          ? data.photoURL
          : user.photoURL || defaults.profile.avatarUrl,
    };
    remoteDailyMinutes =
      typeof data.dailyMinutesDone === 'number'
        ? data.dailyMinutesDone
        : defaults.dailyMinutesDone;
  }

  // Load scoped tasks (bounded with limit)
  const tasksPath = `users/${user.uid}/tasks`;
  let tasks: StudyTask[] = [];
  try {
    const tQuery = query(
      collection(db, 'users', user.uid, 'tasks'),
      where('ownerId', '==', user.uid),
      limit(100)
    );
    const tSnap = await getDocs(tQuery);
    tasks = tSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title ?? ''),
        subjectId: String(data.subjectId ?? 'toc'),
        time: String(data.time ?? '18:00'),
        day: (['Today', 'Tomorrow', 'This Week'].includes(data.day) ? data.day : 'Today') as StudyTask['day'],
        durationMin: Number(data.durationMin) || 30,
        completed: Boolean(data.completed),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, tasksPath);
  }

  // Load scoped bookmarks (bounded with limit)
  const bookmarksPath = `users/${user.uid}/bookmarks`;
  let bookmarks: BookmarkItem[] = [];
  try {
    const bQuery = query(
      collection(db, 'users', user.uid, 'bookmarks'),
      where('ownerId', '==', user.uid),
      limit(100)
    );
    const bSnap = await getDocs(bQuery);
    bookmarks = bSnap.docs.map((d) => {
      const data = d.data();
      const created =
        data.createdAt && typeof data.createdAt.toDate === 'function'
          ? (data.createdAt.toDate() as Date).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            })
          : 'Saved';
      return {
        id: d.id,
        itemId: String(data.itemId ?? d.id),
        kind: (['note', 'paper', 'lesson', 'assistant'].includes(data.kind)
          ? data.kind
          : 'note') as BookmarkItem['kind'],
        title: String(data.title ?? ''),
        subtitle: String(data.subtitle ?? ''),
        savedAt: created,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, bookmarksPath);
  }

  return {
    profile: remoteProfile,
    dailyMinutesDone: remoteDailyMinutes,
    tasks: tasks.length > 0 ? tasks : defaults.tasks,
    bookmarks: bookmarks.length > 0 ? bookmarks : defaults.bookmarks,
  };
}

export async function syncProfileFields(
  userId: string,
  fields: {
    displayName: string;
    photoURL: string;
    semester: string;
    branch: string;
    college: string;
    dailyGoalMinutes: number;
  }
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      displayName: clampString(fields.displayName, 120, 'AIT Student'),
      photoURL: clampString(fields.photoURL, 1024, ''),
      semester: clampString(fields.semester, 40, '5th Sem'),
      branch: clampString(fields.branch, 40, 'ISE'),
      college: clampString(fields.college, 120, 'Akshaya Institute of Technology, Tumkur'),
      dailyGoalMinutes: clampInt(fields.dailyGoalMinutes, 15, 360),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function syncProgressMetrics(
  userId: string,
  xp: number,
  dailyMinutesDone: number
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      xp: clampInt(xp, 0, 1000000),
      dailyMinutesDone: clampInt(dailyMinutesDone, 0, 1440),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function upsertRemoteTask(userId: string, task: StudyTask): Promise<void> {
  const safeTaskId = sanitizeId(task.id, 'task');
  const path = `users/${userId}/tasks/${safeTaskId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'tasks', safeTaskId), {
      ownerId: userId,
      title: clampString(task.title, 160, 'Study session'),
      subjectId: sanitizeId(task.subjectId, 'general').slice(0, 40),
      time: clampString(task.time, 20, '18:00'),
      day: ['Today', 'Tomorrow', 'This Week'].includes(task.day) ? task.day : 'Today',
      durationMin: clampInt(task.durationMin, 5, 240),
      completed: Boolean(task.completed),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleRemoteTask(
  userId: string,
  taskId: string,
  completed: boolean
): Promise<void> {
  const safeTaskId = sanitizeId(taskId, 'task');
  const path = `users/${userId}/tasks/${safeTaskId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'tasks', safeTaskId), {
      completed: Boolean(completed),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function removeRemoteTask(userId: string, taskId: string): Promise<void> {
  const safeTaskId = sanitizeId(taskId, 'task');
  const path = `users/${userId}/tasks/${safeTaskId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'tasks', safeTaskId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function addRemoteBookmark(userId: string, item: BookmarkItem): Promise<void> {
  const safeBmId = sanitizeId(item.id, 'bm');
  const path = `users/${userId}/bookmarks/${safeBmId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'bookmarks', safeBmId), {
      ownerId: userId,
      itemId: sanitizeId(item.itemId, 'item'),
      kind: ['note', 'paper', 'lesson', 'assistant'].includes(item.kind) ? item.kind : 'note',
      title: clampString(item.title, 200, 'Saved item'),
      subtitle: clampString(item.subtitle, 200, 'Study resource'),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeRemoteBookmark(userId: string, bookmarkId: string): Promise<void> {
  const safeBmId = sanitizeId(bookmarkId, 'bm');
  const path = `users/${userId}/bookmarks/${safeBmId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'bookmarks', safeBmId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
