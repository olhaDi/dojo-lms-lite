import { ADMIN_CREDENTIALS, STUDENT_CREDENTIALS } from '@config/env';

/**
 * Demo users created by the app's seed. Credentials come from config/env.ts
 * (ADMIN_* / STUDENT_* in .env).
 * Tests and helpers take users from here and never hard-code credentials.
 */
export const USERS = {
  admin: {
    role: 'admin',
    ...ADMIN_CREDENTIALS,
    name: 'Адміністратор',
  },
  student: {
    role: 'student',
    ...STUDENT_CREDENTIALS,
    name: 'Студент',
  },
} as const;

export type DemoUser = (typeof USERS)[keyof typeof USERS];
