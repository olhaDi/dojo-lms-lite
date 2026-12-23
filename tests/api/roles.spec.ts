import { test, expect } from '@fixtures/fixtures';

/** Roles in the API: a student has no admin rights. studentApi uses the saved session. */

test.describe('Roles: student', () => {
  test(
    'ROLES-001 Student cannot create a course through the admin API',
    { tag: ['@roles', '@regression', '@student'] },
    async ({ studentApi }) => {
      await test.step('1. POST /api/courses as a student → 403', async () => {
        const response = await studentApi.courses.create({
          title: 'Test Course',
          description: 'Test Description',
          category: 'Test Category',
          published: false,
        });
        expect(response.status()).toBe(403);
      });
    },
  );

  test(
    'ROLES-002 Student cannot read the admin course list',
    { tag: ['@roles', '@regression', '@student'] },
    async ({ studentApi }) => {
      await test.step('1. GET /api/admin/courses as a student → 403', async () => {
        expect((await studentApi.courses.adminList()).status()).toBe(403);
      });
    },
  );
});
