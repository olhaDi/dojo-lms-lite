import { test, expect } from '@fixtures/fixtures';
import { createCourse, getAdminCourses } from '@helpers/api-helper';

/** Roles in the API: a student has no admin rights. studentApi uses the saved session. */

test.describe('Roles: student', () => {
  test(
    'ROLES-001 Student cannot create a course through the admin API',
    { tag: ['@roles', '@regression', '@student'] },
    async ({ studentApi }) => {
      await test.step('1. POST /api/courses as a student → 403', async () => {
        const response = await createCourse(studentApi, 'Test Course', 'Test Description', 'Test Category', false);
        expect(response.status()).toBe(403);
      });
    },
  );

  test(
    'ROLES-002 Student cannot read the admin course list',
    { tag: ['@roles', '@regression', '@student'] },
    async ({ studentApi }) => {
      await test.step('1. GET /api/admin/courses as a student → 403', async () => {
        expect((await getAdminCourses(studentApi)).status()).toBe(403);
      });
    },
  );
});
