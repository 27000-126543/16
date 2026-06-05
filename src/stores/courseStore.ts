import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Course, QueueItem } from '../types';
import { courses as mockCourses } from '../data/courses';

const LOCK_DURATION = 15 * 60 * 1000;
const DEFAULT_STUDENT_ID = 'S2023001';

interface CourseStore {
  courses: Course[];
  enrolledIds: string[];
  queueItems: QueueItem[];
  enroll: (courseId: string) => void;
  queue: (courseId: string) => void;
  dropCourse: (courseId: string) => void;
  confirmSeat: (courseId: string) => void;
  checkExpiredLocks: () => void;
}

export const useCourseStore = create<CourseStore>()(
  persist(
    (set, get) => ({
      courses: mockCourses,
      enrolledIds: [],
      queueItems: [],

      enroll: (courseId) => {
        const state = get();
        const course = state.courses.find((c) => c.id === courseId);
        if (!course) return;
        if (state.enrolledIds.includes(courseId)) return;

        if (course.enrolled < course.maxStudents) {
          set((s) => ({
            enrolledIds: [...s.enrolledIds, courseId],
            courses: s.courses.map((c) =>
              c.id === courseId ? { ...c, enrolled: c.enrolled + 1 } : c
            ),
          }));
        } else {
          get().queue(courseId);
        }
      },

      queue: (courseId) => {
        const state = get();
        const studentId = DEFAULT_STUDENT_ID;
        if (
          state.queueItems.some(
            (q) => q.courseId === courseId && q.studentId === studentId
          )
        )
          return;

        const sameCourseQueue = state.queueItems.filter(
          (q) => q.courseId === courseId
        );
        const totalInQueue = sameCourseQueue.length + 1;
        const position = totalInQueue;

        const newQueueItem: QueueItem = {
          courseId,
          studentId,
          position,
          totalInQueue,
          joinedAt: Date.now(),
          status: 'queuing',
        };

        set((s) => ({
          queueItems: s.queueItems
            .map((q) => (q.courseId === courseId ? { ...q, totalInQueue } : q))
            .concat(newQueueItem),
        }));
      },

      dropCourse: (courseId) => {
        const state = get();
        if (!state.enrolledIds.includes(courseId)) return;

        set((s) => ({
          enrolledIds: s.enrolledIds.filter((id) => id !== courseId),
          courses: s.courses.map((c) =>
            c.id === courseId
              ? { ...c, enrolled: Math.max(0, c.enrolled - 1) }
              : c
          ),
          queueItems: s.queueItems.filter(
            (q) =>
              !(
                q.courseId === courseId &&
                q.studentId === DEFAULT_STUDENT_ID
              )
          ),
        }));

        get().checkExpiredLocks();

        setTimeout(() => {
          const currentState = get();
          const waitingQueue = currentState.queueItems
            .filter(
              (q) => q.courseId === courseId && q.status === 'queuing'
            )
            .sort((a, b) => a.position - b.position);

          if (waitingQueue.length > 0) {
            const nextStudent = waitingQueue[0];
            set((s) => ({
              queueItems: s.queueItems.map((q) =>
                q.courseId === nextStudent.courseId &&
                q.studentId === nextStudent.studentId
                  ? {
                      ...q,
                      status: 'locked',
                      lockedUntil: Date.now() + LOCK_DURATION,
                    }
                  : q
              ),
            }));
          }
        }, 0);
      },

      confirmSeat: (courseId) => {
        const state = get();
        const studentId = DEFAULT_STUDENT_ID;
        const queueItem = state.queueItems.find(
          (q) => q.courseId === courseId && q.studentId === studentId
        );

        if (!queueItem || queueItem.status !== 'locked') return;
        if (
          queueItem.lockedUntil &&
          Date.now() > queueItem.lockedUntil
        ) {
          set((s) => ({
            queueItems: s.queueItems.map((q) =>
              q.courseId === courseId && q.studentId === studentId
                ? { ...q, status: 'expired' }
                : q
            ),
          }));
          return;
        }

        set((s) => ({
          enrolledIds: [...s.enrolledIds, courseId],
          courses: s.courses.map((c) =>
            c.id === courseId ? { ...c, enrolled: c.enrolled + 1 } : c
          ),
          queueItems: s.queueItems.map((q) =>
            q.courseId === courseId && q.studentId === studentId
              ? { ...q, status: 'confirmed' }
              : q
          ),
        }));
      },

      checkExpiredLocks: () => {
        const now = Date.now();
        set((s) => ({
          queueItems: s.queueItems.map((q) => {
            if (
              q.status === 'locked' &&
              q.lockedUntil &&
              now > q.lockedUntil
            ) {
              return { ...q, status: 'expired' };
            }
            return q;
          }),
        }));
      },
    }),
    {
      name: 'course-storage',
    }
  )
);
