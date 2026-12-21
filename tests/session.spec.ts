import { test, expect } from '@fixtures/fixtures';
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

    test('saved student session opens "Моє навчання" without signing in', async ({ dashboardPage }) => {
      await test.step('open the dashboard', async () => {
        await dashboardPage.goto();
      });

      await test.step('the student is signed in and sees no admin link', async () => {
        await expect(dashboardPage.heading).toBeVisible();
        await expect(dashboardPage.header.userName).toHaveText('Студент');
        await expect(dashboardPage.header.manageCoursesLink).toBeHidden();
      });
    });
  });

  test.describe('admin', () => {
    test.use({ storageState: ADMIN_STATE });

    test('saved admin session opens "Керування курсами" without signing in', async ({ adminCoursesPage }) => {
      await test.step('open the admin course list', async () => {
        await adminCoursesPage.goto();
      });

      await test.step('the admin is signed in', async () => {
        await expect(adminCoursesPage.heading).toBeVisible();
        await expect(adminCoursesPage.header.userName).toHaveText('Адміністратор');
      });
    });
  });
});

test.describe('Session: dojo_session cookie', () => {
  test('session cookie is httpOnly, SameSite=Lax, for the whole site and lasts 7 days', async ({
    student,
    browserSession,
    coursesPage,
  }) => {
    const cookie = await test.step('put the new student\'s session into the browser', async () => {
      await browserSession.useSessionOf(student.api);
      return browserSession.sessionCookie();
    });

    await test.step('the cookie attributes', async () => {
      expect(cookie).toBeDefined();
      expect(cookie!.value).toMatch(/^[a-f0-9]{64}$/);
      expect(cookie!.httpOnly).toBe(true);
      expect(cookie!.sameSite).toBe('Lax');
      expect(cookie!.path).toBe('/');
    });

    await test.step('expires in about 7 days', async () => {
      const secondsLeft = cookie!.expires - Date.now() / 1000;
      expect(secondsLeft).toBeGreaterThan(SEVEN_DAYS - 60);
      expect(secondsLeft).toBeLessThanOrEqual(SEVEN_DAYS);
    });

    await test.step('httpOnly: page scripts cannot read it', async () => {
      await coursesPage.goto();
      expect(await browserSession.cookiesVisibleToScripts()).not.toContain('dojo_session');
    });
  });

  test('user without the session cookie is a guest again', async ({
    student,
    browserSession,
    dashboardPage,
    signInPage,
  }) => {
    await test.step('the student is signed in', async () => {
      await browserSession.useSessionOf(student.api);
      await dashboardPage.goto();
      await expect(dashboardPage.header.userName).toHaveText(student.name);
    });

    await test.step('remove all cookies', async () => {
      await browserSession.clear();
    });

    await test.step('/dashboard now sends the user to the sign-in form', async () => {
      await dashboardPage.goto();
      await expect(signInPage.heading).toBeVisible();
      await expect(signInPage.header.signInLink).toBeVisible();
    });
  });

  test('forged session cookie is not accepted', async ({ browserSession, dashboardPage, signInPage }) => {
    await test.step('put a made-up token into the cookie', async () => {
      await browserSession.setSessionToken('a'.repeat(64));
    });

    await test.step('the browser is treated as a guest', async () => {
      await dashboardPage.goto();
      await expect(signInPage.heading).toBeVisible();
    });

    await test.step('the API answers 401', async () => {
      expect((await getAdminCourses(browserSession.request)).status()).toBe(401);
    });
  });

  test('sign-out removes the cookie and ends the session on the server', async ({
    student,
    browserSession,
    dashboardPage,
    signInPage,
  }) => {
    const oldCookie = await test.step('the student is signed in; keep a copy of the cookie', async () => {
      await browserSession.useSessionOf(student.api);
      return (await browserSession.sessionCookie())!;
    });

    await test.step('click "Вийти"', async () => {
      await dashboardPage.goto();
      await dashboardPage.header.signOut();
    });

    await test.step('the sign-in form opens and the browser has no session cookie', async () => {
      await expect(signInPage.heading).toBeVisible();
      await expect(signInPage.header.signInLink).toBeVisible();
      expect(await browserSession.sessionCookie()).toBeUndefined();
    });

    await test.step('the old cookie put back does not work: the server deleted the session', async () => {
      await browserSession.restoreCookie(oldCookie);
      await dashboardPage.goto();
      await expect(signInPage.heading).toBeVisible();
    });

    await test.step('the API client with the same token is signed out too', async () => {
      expect((await getAdminCourses(student.api)).status()).toBe(401);
    });
  });
});
