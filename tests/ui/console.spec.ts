import { test, expect } from '@fixtures/fixtures';
import { ADMIN_STATE, STUDENT_STATE } from '@helpers/session';

/**
 * Console errors: the main pages open without console.error and without
 * uncaught JavaScript exceptions. The consoleErrors fixture collects them.
 * Data-driven: one test per role and page, generated from the table below.
 */

const NO_COOKIES = { cookies: [], origins: [] };

const pagesByRole = [
  {
    role: 'guest',
    storageState: NO_COOKIES,
    tags: [],
    pages: [
      { id: 'CONSOLE-001', path: '/courses' },
      { id: 'CONSOLE-002', path: '/sign-in' },
      { id: 'CONSOLE-003', path: '/sign-up' },
    ],
  },
  {
    role: 'student',
    storageState: STUDENT_STATE,
    tags: ['@student'],
    pages: [
      { id: 'CONSOLE-004', path: '/courses' },
      { id: 'CONSOLE-005', path: '/dashboard' },
    ],
  },
  {
    role: 'admin',
    storageState: ADMIN_STATE,
    tags: ['@admin'],
    pages: [
      { id: 'CONSOLE-006', path: '/courses' },
      { id: 'CONSOLE-007', path: '/dashboard' },
      { id: 'CONSOLE-008', path: '/admin/courses' },
    ],
  },
];

test.describe('Console errors', () => {
  for (const { role, storageState, tags, pages } of pagesByRole) {
    test.describe(`as ${role}`, () => {
      test.use({ storageState });

      for (const { id, path } of pages) {
        test(
          `${id} ${role} opens ${path} without console errors`,
          { tag: ['@console', '@regression', ...tags] },
          async ({ coursesPage, consoleErrors }) => {
            await test.step(`1. open ${path}`, async () => {
              expect(await coursesPage.openPath(path)).toBe(200);
            });

            await test.step('2. no console.error and no uncaught exceptions', async () => {
              expect(consoleErrors).toEqual([]);
            });
          },
        );
      }
    });
  }

  test(
    'CONSOLE-009 consoleErrors fixture catches console.error and uncaught exceptions',
    { tag: ['@console', '@regression'] },
    async ({ coursesPage, consoleErrors }) => {
      // Checks the check itself: if the fixture missed errors, the tests above would prove nothing
      await test.step('1. open a page', async () => {
        await coursesPage.openPath('/courses');
      });

      await test.step('2. the page logs an error and throws an uncaught exception', async () => {
        await coursesPage.logConsoleError('test error');
        await coursesPage.throwUncaughtError('uncaught test error');
      });

      await test.step('3. the fixture has collected both', async () => {
        await expect.poll(() => consoleErrors.length).toBe(2);
        expect(consoleErrors[0]).toContain('test error');
        expect(consoleErrors[1]).toBe('pageerror: uncaught test error');
      });
    },
  );
});
