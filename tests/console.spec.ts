import { test, expect } from '@fixtures/fixtures';
import { ADMIN_STATE, STUDENT_STATE } from '@helpers/session';

/**
 * Console errors: the main pages open without console.error and without
 * uncaught JavaScript exceptions. The consoleErrors fixture collects them.
 * Data-driven: one test per role and page.
 */

const roles = [
  {
    role: 'guest',
    storageState: undefined,
    pages: ['/courses', '/sign-in', '/sign-up'],
  },
  {
    role: 'student',
    storageState: STUDENT_STATE,
    pages: ['/courses', '/dashboard'],
  },
  {
    role: 'admin',
    storageState: ADMIN_STATE,
    pages: ['/courses', '/dashboard', '/admin/courses'],
  },
];

for (const { role, storageState, pages } of roles) {
  test.describe(`No console errors for ${role}`, () => {
    // A guest starts with no cookies at all
    test.use({ storageState: storageState ?? { cookies: [], origins: [] } });

    for (const path of pages) {
      test(`on ${path}`, async ({ page, consoleErrors }) => {
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        // Wait until all scripts have loaded and run
        await page.waitForLoadState('load');
        await expect(page.locator('main')).toBeVisible();

        expect(consoleErrors).toEqual([]);
      });
    }
  });
}

test('the fixture catches errors in the page', async ({ page, consoleErrors }) => {
  // Checks the check itself: a page that does log an error must fail the assertion above
  await page.goto('/courses');
  // eslint-disable-next-line no-console -- the error is logged on purpose
  await page.evaluate(() => console.error('test error'));
  await page.evaluate(() => setTimeout(() => {
    throw new Error('uncaught test error');
  }));

  await expect.poll(() => consoleErrors.length).toBe(2);
  expect(consoleErrors[0]).toContain('test error');
  expect(consoleErrors[1]).toBe('pageerror: uncaught test error');
});
