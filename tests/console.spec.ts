import { test, expect } from '@fixtures/fixtures';
import { ADMIN_STATE, STUDENT_STATE } from '@helpers/session';

/**
 * Console errors: the main pages open without console.error and without
 * uncaught JavaScript exceptions. The consoleErrors fixture collects them.
 * Data-driven: one test per role and page, generated from the table below.
 */

const NO_COOKIES = { cookies: [], origins: [] };

const pagesByRole = [
  { role: 'guest', storageState: NO_COOKIES, paths: ['/courses', '/sign-in', '/sign-up'] },
  { role: 'student', storageState: STUDENT_STATE, paths: ['/courses', '/dashboard'] },
  { role: 'admin', storageState: ADMIN_STATE, paths: ['/courses', '/dashboard', '/admin/courses'] },
];

test.describe('Console errors', () => {
  for (const { role, storageState, paths } of pagesByRole) {
    test.describe(`as ${role}`, () => {
      test.use({ storageState });

      for (const path of paths) {
        test(`${role} opens ${path} without console errors`, async ({ coursesPage, consoleErrors }) => {
          await test.step(`open ${path}`, async () => {
            expect(await coursesPage.openPath(path)).toBe(200);
          });

          await test.step('no console.error and no uncaught exceptions', async () => {
            expect(consoleErrors).toEqual([]);
          });
        });
      }
    });
  }

  test('consoleErrors fixture catches console.error and uncaught exceptions', async ({
    coursesPage,
    consoleErrors,
  }) => {
    // Checks the check itself: if the fixture missed errors, the tests above would prove nothing
    await test.step('open a page', async () => {
      await coursesPage.openPath('/courses');
    });

    await test.step('the page logs an error and throws an uncaught exception', async () => {
      await coursesPage.logConsoleError('test error');
      await coursesPage.throwUncaughtError('uncaught test error');
    });

    await test.step('the fixture has collected both', async () => {
      await expect.poll(() => consoleErrors.length).toBe(2);
      expect(consoleErrors[0]).toContain('test error');
      expect(consoleErrors[1]).toBe('pageerror: uncaught test error');
    });
  });
});
