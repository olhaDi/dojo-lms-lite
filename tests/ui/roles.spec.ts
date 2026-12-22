import { test, expect } from '@fixtures/fixtures';

/** Roles in the UI: a student is kept out of the admin area. studentApi uses the saved session. */

test.describe('Roles: student', () => {
  test(
    'ROLES-003 Student opening the admin area is sent to the dashboard',
    { tag: ['@roles', '@regression', '@student'] },
    async ({ browserSession, studentApi, adminCoursesPage, dashboardPage }) => {
      await test.step('1. open /admin/courses as a student', async () => {
        await browserSession.useSessionOf(studentApi);
        await adminCoursesPage.goto();
      });

      await test.step('2. the app opens "Моє навчання" instead', async () => {
        await expect(dashboardPage.heading).toBeVisible();
        await expect(adminCoursesPage.heading).toBeHidden();
      });
    },
  );
});
