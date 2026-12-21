import { test as setup, expect } from '@playwright/test';
import { signInViaApi } from '@helpers/api-helper';
import { ADMIN_STATE, STUDENT_STATE } from '@helpers/session';

/**
 * Runs once before all tests (project "setup" in playwright.config.ts).
 * Signs in through the API and saves the session cookie (dojo_session)
 * to a file. Tests load that file instead of signing in again:
 * the app allows only 20 sign-ins per 15 minutes per email.
 */
const users = [
  {
    role: 'admin',
    email: process.env.ADMIN_EMAIL ?? 'admin@dojo.test',
    password: process.env.ADMIN_PASSWORD ?? 'Admin-demo-2026!',
    file: ADMIN_STATE,
  },
  {
    role: 'student',
    email: process.env.STUDENT_EMAIL ?? 'student@dojo.test',
    password: process.env.STUDENT_PASSWORD ?? 'Student-demo-2026!',
    file: STUDENT_STATE,
  },
];

setup.describe('Auth setup', () => {
  for (const user of users) {
    setup(`save the ${user.role} session`, async ({ request }) => {
      await setup.step(`sign in as ${user.role} through the API`, async () => {
        const response = await signInViaApi(request, user.email, user.password);
        expect(response.status()).toBe(200);
        expect((await response.json()).user.email).toBe(user.email);
      });

      await setup.step(`save the session cookie to ${user.file}`, async () => {
        const state = await request.storageState({ path: user.file });
        expect(state.cookies.map((cookie) => cookie.name)).toContain('dojo_session');
      });
    });
  }
});
