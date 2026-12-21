import { test, expect } from '@fixtures/fixtures';
import { BASE_URL, registerStudent, useSession, STUDENT_STATE, ADMIN_STATE } from '@helpers/session';

/**
 * User session and cookies.
 * The app keeps the session in one cookie, dojo_session: httpOnly, SameSite=Lax,
 * 7 days. The server stores only a hash of it, so sign-out ends the session
 * on the server too, not just in the browser.
 */

const SESSION_COOKIE = 'dojo_session';
const SEVEN_DAYS = 7 * 24 * 60 * 60;

test.describe('Saved session (storageState from auth.setup.ts)', () => {
  test.describe('student', () => {
    test.use({ storageState: STUDENT_STATE });

    test('opens "Моє навчання" without signing in', async ({ dashboardPage, page }) => {
      await dashboardPage.goto();

      await expect(page).toHaveURL(/\/dashboard$/);
      await expect(dashboardPage.heading).toBeVisible();
      await expect(dashboardPage.header.userName).toHaveText('Студент');
      await expect(dashboardPage.header.manageCoursesLink).toBeHidden();
    });
  });

  test.describe('admin', () => {
    test.use({ storageState: ADMIN_STATE });

    test('opens "Керування курсами" without signing in', async ({ adminCoursesPage, page }) => {
      await adminCoursesPage.goto();

      await expect(page).toHaveURL(/\/admin\/courses$/);
      await expect(adminCoursesPage.heading).toBeVisible();
      await expect(adminCoursesPage.header.userName).toHaveText('Адміністратор');
    });
  });
});

test.describe('Session cookie', () => {
  test('is set on sign-up: httpOnly, SameSite=Lax, for the whole site, 7 days', async ({
    playwright,
    page,
  }) => {
    const student = await registerStudent(playwright);
    await useSession(page, student.api);

    const cookies = await page.context().cookies();
    const session = cookies.find((c) => c.name === SESSION_COOKIE);

    expect(session).toBeDefined();
    expect(session!.value).toMatch(/^[a-f0-9]{64}$/);
    expect(session!.httpOnly).toBe(true);
    expect(session!.sameSite).toBe('Lax');
    expect(session!.path).toBe('/');
    // Expires in about 7 days (a minute of slack for slow runs)
    const secondsLeft = session!.expires - Date.now() / 1000;
    expect(secondsLeft).toBeGreaterThan(SEVEN_DAYS - 60);
    expect(secondsLeft).toBeLessThanOrEqual(SEVEN_DAYS);

    // httpOnly: page scripts cannot read the cookie
    await page.goto('/courses');
    expect(await page.evaluate(() => document.cookie)).not.toContain(SESSION_COOKIE);

    await student.api.dispose();
  });

  test('without the cookie the user is a guest again', async ({ playwright, dashboardPage, page }) => {
    const student = await registerStudent(playwright);
    await useSession(page, student.api);
    await dashboardPage.goto();
    await expect(dashboardPage.header.userName).toHaveText(student.name);

    await page.context().clearCookies();
    await dashboardPage.goto();

    // /dashboard needs a session: the app sends a guest to /sign-in
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(dashboardPage.header.signInLink).toBeVisible();

    await student.api.dispose();
  });

  test('a forged cookie is not accepted', async ({ dashboardPage, page }) => {
    await page.context().addCookies([
      { name: SESSION_COOKIE, value: 'a'.repeat(64), url: BASE_URL },
    ]);

    await dashboardPage.goto();
    await expect(page).toHaveURL(/\/sign-in$/);

    // The API does not accept it either
    expect((await page.request.get('/api/admin/courses')).status()).toBe(401);
  });

  test('sign-out removes the cookie and ends the session on the server', async ({
    playwright,
    dashboardPage,
    page,
  }) => {
    const student = await registerStudent(playwright);
    await useSession(page, student.api);
    const oldCookie = (await page.context().cookies()).find((c) => c.name === SESSION_COOKIE)!;

    await dashboardPage.goto();
    await dashboardPage.header.signOut();

    // The browser no longer has the cookie
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(dashboardPage.header.signInLink).toBeVisible();
    expect((await page.context().cookies()).map((c) => c.name)).not.toContain(SESSION_COOKIE);

    // Putting the old cookie back does not help: the server has deleted the session
    await page.context().addCookies([oldCookie]);
    await dashboardPage.goto();
    await expect(page).toHaveURL(/\/sign-in$/);
    // The API context had the same token, so it is signed out too
    expect((await student.api.get('/api/admin/courses')).status()).toBe(401);

    await student.api.dispose();
  });
});
