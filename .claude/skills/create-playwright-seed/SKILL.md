---
name: create-playwright-seed
description: Create or update a Playwright seed test (tests/seed.spec.ts) for the Dojo LMS Lite app — a minimal test that puts the browser in the starting state (app open, optionally logged in as admin or student) so playwright-cli and test-generation sessions can begin from it. Use when the user asks for a seed test, a starting point for generating tests, or a logged-in fixture for Dojo LMS.
---

# Create a Playwright seed test for Dojo LMS Lite

A **seed test** lands the page in the state every scenario starts from. Planning and
generating tests with playwright-cli begins here (`npx playwright test tests/seed.spec.ts --debug=cli`,
then `playwright-cli attach <session>`). See the playwright-cli skill,
`references/test-generation.md`, section 1.2–1.3.

## 1. Find the target project

- Default: `dojo.lms.lite/` (it has `playwright.config.ts`, `tests/`, and `tests/support/helpers.ts`).
- If the user names another test project (e.g. `e2e-tests/`), use that one, and check it has a
  `playwright.config.ts` with a `baseURL`. If it doesn't, tell the user and offer to add one.
- Read the project's `playwright.config.ts` for `testDir`, `testMatch` and `baseURL` — the seed must
  match `testMatch` (in dojo.lms.lite: `**/*.spec.ts` under `./tests`).

## 2. Reuse what exists — don't duplicate

In `dojo.lms.lite/tests/support/helpers.ts` there already are:

- `login(page, role)` — UI login via `/sign-in`, `role` is `"admin"` (default) or `"student"`, ends on `/dashboard`.
- `apiLogin(request, role)` — login over `/api/auth/sign-in`.
- `createCourse(request, extra)` — creates a published course over the API, returns its id.
- `test`, `expect`, `origin` (`http://127.0.0.1:3106`).

The e2e server (`scripts/e2e-server.mjs`) starts on a fresh temporary SQLite DB seeded with
`admin@dojo.test` and `student@dojo.test`. Take credentials from `helpers.ts`; never hard-code them
in new files.

## 3. Ask only what is unclear

Which starting state? Default to **logged in as admin on /dashboard**. Other options: anonymous on
`/courses`, logged in as student.

## 4. Write the files

Put fixtures in `tests/support/fixtures.ts` (create, or extend if present):

```ts
import { test as base, expect } from '@playwright/test';
import { login } from './helpers';
export { expect };

type Fixtures = {
  adminPage: import('@playwright/test').Page;
  studentPage: import('@playwright/test').Page;
};

export const test = base.extend<Fixtures>({
  adminPage: async ({ page }, use) => {
    await login(page, 'admin');
    await use(page);
  },
  studentPage: async ({ page }, use) => {
    await login(page, 'student');
    await use(page);
  },
});
```

Then `tests/seed.spec.ts`:

```ts
import { test, expect } from './support/fixtures';

test('seed', async ({ adminPage }) => {
  // Starting point for test generation: logged in as admin on the dashboard.
  await expect(adminPage).toHaveURL(/dashboard/);
});
```

Adjust the fixture used (`adminPage` / `studentPage` / plain `page` with `page.goto("/courses")`)
to the chosen starting state. Keep the seed body minimal — no scenario steps.

## 5. Verify

From the project folder (build first if `.next/standalone` is missing: `npm run build`):

```bash
npx playwright test tests/seed.spec.ts
```

Report the result honestly. If it fails, show the error and fix the cause before finishing.
