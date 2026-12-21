import { test, expect } from '@fixtures/fixtures';
import { createCourse, getAdminCourses } from '@helpers/api-helper';

/** Roles: a student has no admin rights. studentApi uses the session saved by auth.setup.ts. */

test.describe('Roles: student', () => {
  test('student cannot create a course through the admin API', async ({ studentApi }) => {
    await test.step('POST /api/courses as a student → 403', async () => {
      const response = await createCourse(studentApi, 'Test Course', 'Test Description', 'Test Category', false);
      expect(response.status()).toBe(403);
    });
  });

  test('student cannot read the admin course list', async ({ studentApi }) => {
    await test.step('GET /api/admin/courses as a student → 403', async () => {
      expect((await getAdminCourses(studentApi)).status()).toBe(403);
    });
  });

  test('student opening the admin area is sent to the dashboard', async ({
    browserSession,
    studentApi,
    adminCoursesPage,
    dashboardPage,
  }) => {
    await test.step('open /admin/courses as a student', async () => {
      await browserSession.useSessionOf(studentApi);
      await adminCoursesPage.goto();
    });

    await test.step('the app opens "Моє навчання" instead', async () => {
      await expect(dashboardPage.heading).toBeVisible();
      await expect(adminCoursesPage.heading).toBeHidden();
    });
  });
});
