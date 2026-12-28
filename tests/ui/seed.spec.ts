import { test, expect } from '@fixtures/fixtures';
import { USERS } from '@data/users';

/**
 * Seed: the starting state for planning and generating tests with playwright-cli
 * (see .claude/agents). Run it paused and attach the CLI:
 *   PLAYWRIGHT_HTML_OPEN=never npx playwright test tests/ui/seed.spec.ts --debug=cli
 * It is also an ordinary test: the admin's saved session opens the dashboard.
 */

test.describe('Seed', () => {
  test.use({ signedInAs: 'admin' });

  test(
    'SEED-001 admin is signed in on the dashboard',
    { tag: ['@seed', '@regression', '@admin'] },
    async ({ dashboardPage }) => {
      await test.step('1. open the dashboard', async () => {
        await dashboardPage.goto();
      });

      await test.step('2. the admin is signed in', async () => {
        await expect(dashboardPage.heading).toBeVisible();
        await expect(dashboardPage.header.userName).toHaveText(USERS.admin.name);
      });
    },
  );
});
