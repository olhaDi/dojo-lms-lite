import { test as setup, expect } from '@fixtures/fixtures';
import { ADMIN_STATE, STUDENT_STATE, SESSION_COOKIE } from '@utils';
import { USERS } from '@data/users';

/**
 * Runs once before all tests (project "setup" in playwright.config.ts).
 * Signs in through the API and saves the session cookie (dojo_session)
 * to a file. Tests load that file instead of signing in again:
 * the app allows only 20 sign-ins per 15 minutes per email.
 */
const users = [
  { ...USERS.admin, file: ADMIN_STATE },
  { ...USERS.student, file: STUDENT_STATE },
];

setup.describe('Auth setup', () => {
  for (const user of users) {
    setup(`save the ${user.role} session`, async ({ guestApi }) => {
      await setup.step(`sign in as ${user.role} through the API`, async () => {
        const response = await guestApi.auth.signIn(user);
        expect(response.status()).toBe(200);
        expect((await response.json()).user.email).toBe(user.email);
      });

      await setup.step(`save the session cookie to the file`, async () => {
        const state = await guestApi.request.storageState({ path: user.file });
        expect(state.cookies.map((cookie) => cookie.name)).toContain(SESSION_COOKIE);
      });
    });
  }
});
