import { test, expect } from '@fixtures/fixtures';
import { USERS } from '@data/users';
import { getAdminCourses } from '@helpers/api-helper';
import { STUDENT_STATE, ADMIN_STATE } from '@helpers/session';

/**
 * User session and cookies.
 * The app keeps the session in one cookie, dojo_session: httpOnly, SameSite=Lax,
 * 7 days. The server stores only a hash of it, so sign-out ends the session
 * on the server too, not just in the browser.
 */

const SEVEN_DAYS = 7 * 24 * 60 * 60;

test.describe('Session: saved storageState from auth.setup.ts', () => {
  test.describe('student', () => {
    test.use({ storageState: STUDENT_STATE });

    test(
      'AUTH-005 saved student session opens "Моє навчання" without signing in',
      { tag: ['@auth', '@regression', '@student'] },
      async ({ dashboardPage }) => {
        await test.step('1. open the dashboard', async () => {
          await dashboardPage.goto();
        });

        await test.step('2. the student is signed in and sees no admin link', async () => {
          await expect(dashboardPage.heading).toBeVisible();
          await expect(dashboardPage.header.userName).toHaveText(USERS.student.name);
          await expect(dashboardPage.header.manageCoursesLink).toBeHidden();
        });
      },
    );
  });

  test.describe('admin', () => {
    test.use({ storageState: ADMIN_STATE });

    test(
      'AUTH-006 saved admin session opens "Керування курсами" without signing in',
      { tag: ['@auth', '@regression', '@admin'] },
      async ({ adminCoursesPage }) => {
        await test.step('1. open the admin course list', async () => {
          await adminCoursesPage.goto();
        });

        await test.step('2. the admin is signed in', async () => {
          await expect(adminCoursesPage.heading).toBeVisible();
          await expect(adminCoursesPage.header.userName).toHaveText(USERS.admin.name);
        });
      },
    );
  });
});

test.describe('Session: dojo_session cookie', () => {
  test(
    'AUTH-007 session cookie is httpOnly, SameSite=Lax, for the whole site and lasts 7 days',
    { tag: ['@auth', '@regression', '@student'] },
    async ({ student, browserSession, coursesPage }) => {
      const cookie = await test.step("1. put the new student's session into the browser", async () => {
        await browserSession.useSessionOf(student.api);
        return browserSession.sessionCookie();
      });

      await test.step('2. the cookie attributes', async () => {
        expect(cookie).toBeDefined();
        expect(cookie!.value).toMatch(/^[a-f0-9]{64}$/);
        expect(cookie!.httpOnly).toBe(true);
        expect(cookie!.sameSite).toBe('Lax');
        expect(cookie!.path).toBe('/');
      });

      await test.step('3. expires in about 7 days', async () => {
        const secondsLeft = cookie!.expires - Date.now() / 1000;
        expect(secondsLeft).toBeGreaterThan(SEVEN_DAYS - 60);
        expect(secondsLeft).toBeLessThanOrEqual(SEVEN_DAYS);
      });

      await test.step('4. httpOnly: page scripts cannot read it', async () => {
        await coursesPage.goto();
        expect(await browserSession.cookiesVisibleToScripts()).not.toContain('dojo_session');
      });
    },
  );

  test(
    'AUTH-008 user without the session cookie is a guest again',
    { tag: ['@auth', '@regression', '@student'] },
    async ({ student, browserSession, dashboardPage, signInPage }) => {
      await test.step('1. the student is signed in', async () => {
        await browserSession.useSessionOf(student.api);
        await dashboardPage.goto();
        await expect(dashboardPage.header.userName).toHaveText(student.name);
      });

      await test.step('2. remove all cookies', async () => {
        await browserSession.clear();
      });

      await test.step('3. /dashboard now sends the user to the sign-in form', async () => {
        await dashboardPage.goto();
        await expect(signInPage.heading).toBeVisible();
        await expect(signInPage.header.signInLink).toBeVisible();
      });
    },
  );

  test(
    'AUTH-009 forged session cookie is not accepted',
    { tag: ['@auth', '@regression'] },
    async ({ browserSession, dashboardPage, signInPage }) => {
      await test.step('1. put a made-up token into the cookie', async () => {
        await browserSession.setSessionToken('a'.repeat(64));
      });

      await test.step('2. the browser is treated as a guest', async () => {
        await dashboardPage.goto();
        await expect(signInPage.heading).toBeVisible();
      });

      await test.step('3. the API answers 401', async () => {
        expect((await getAdminCourses(browserSession.request)).status()).toBe(401);
      });
    },
  );

  test(
    'AUTH-010 sign-out removes the cookie and ends the session on the server',
    { tag: ['@auth', '@regression', '@student'] },
    async ({ student, browserSession, dashboardPage, signInPage }) => {
      const oldCookie = await test.step('1. the student is signed in; keep a copy of the cookie', async () => {
        await browserSession.useSessionOf(student.api);
        return (await browserSession.sessionCookie())!;
      });

      await test.step('2. click "Вийти"', async () => {
        await dashboardPage.goto();
        await dashboardPage.header.signOut();
      });

      await test.step('3. the sign-in form opens and the browser has no session cookie', async () => {
        await expect(signInPage.heading).toBeVisible();
        await expect(signInPage.header.signInLink).toBeVisible();
        expect(await browserSession.sessionCookie()).toBeUndefined();
      });

      await test.step('4. the old cookie put back does not work: the server deleted the session', async () => {
        await browserSession.restoreCookie(oldCookie);
        await dashboardPage.goto();
        await expect(signInPage.heading).toBeVisible();
      });

      await test.step('5. the API client with the same token is signed out too', async () => {
        expect((await getAdminCourses(student.api)).status()).toBe(401);
      });
    },
  );
});
