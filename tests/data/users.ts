/**
 * Demo users created by the app's seed. Credentials come from .env
 * (ADMIN_* / STUDENT_*); the defaults match the app's .env.example.
 * Tests and helpers take users from here and never hard-code credentials.
 */
export const USERS = {
  admin: {
    role: 'admin',
    email: process.env.ADMIN_EMAIL ?? 'admin@dojo.test',
    password: process.env.ADMIN_PASSWORD ?? 'Admin-demo-2026!',
    name: 'Адміністратор',
  },
  student: {
    role: 'student',
    email: process.env.STUDENT_EMAIL ?? 'student@dojo.test',
    password: process.env.STUDENT_PASSWORD ?? 'Student-demo-2026!',
    name: 'Студент',
  },
} as const;

export type DemoUser = (typeof USERS)[keyof typeof USERS];
