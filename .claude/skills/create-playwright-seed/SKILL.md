---
name: create-playwright-seed
description: Create or update a Playwright seed test (tests/ui/seed.spec.ts) for the Dojo LMS Lite test project in this repo — a minimal test that puts the browser in the starting state (app open, optionally signed in as admin or student) so playwright-cli and test-generation sessions can begin from it. Use when the user asks for a seed test, a starting point for generating tests, or a signed-in starting state for Dojo LMS.
---

# Create a Playwright seed test for Dojo LMS Lite

A **seed test** lands the page in the state every scenario starts from. Planning and generating
tests with playwright-cli begins here:

```bash
PLAYWRIGHT_HTML_OPEN=never npx playwright test tests/ui/seed.spec.ts --debug=cli
# wait for the tw-XXXX session name, then:
playwright-cli attach tw-XXXX
```

See the playwright-cli skill, `references/test-generation.md`, sections 1.2–1.3.

## 1. What already exists — reuse it

- `tests/ui/seed.spec.ts` — the default seed: signed in as admin on the dashboard (`SEED-001`).
  Update it rather than adding a second seed for the same state.
- `tests/fixtures/fixtures.ts` — import `test` and `expect` from `@fixtures/fixtures`
  (or `@fixtures/course-fixtures` if the seed needs a course). Useful fixtures:
  - option `signedInAs: 'admin' | 'student' | null` — the page starts with that demo user's saved
    session (signed in once per worker through the API). `null` (default) is a guest.
  - page objects: `dashboardPage`, `signInPage`, `signUpPage`, `catalogPage`, …
  - `publishedCourse`, `draftCourseId` (course fixtures) — created through the API and deleted after.
- Demo users: `USERS` from `@data/users`; credentials come from `.env` through `config/env.ts`.
  Never hard-code emails or passwords.
- The app must run at `BASE_URL` (`npm run dev` in the app repo, see `README.md`).

## 2. Ask only what is unclear

Which starting state? Default: **signed in as admin on /dashboard** (the existing seed). Other
options: a guest on `/courses`, signed in as student, a published course ready.

## 3. Write the seed

Same rules as other specs: ID, tags, numbered `test.step`s, no hooks, no raw locators. Keep the body
minimal — open the starting page and check it loaded, no scenario steps.

```ts
import { test, expect } from '@fixtures/fixtures';
import { USERS } from '@data/users';

test.describe('Seed', () => {
  test.use({ signedInAs: 'student' });

  test(
    'SEED-002 student is signed in on the dashboard',
    { tag: ['@seed', '@regression', '@student'] },
    async ({ dashboardPage }) => {
      await test.step('1. open the dashboard', async () => {
        await dashboardPage.goto();
      });

      await test.step('2. the student is signed in', async () => {
        await expect(dashboardPage.header.userName).toHaveText(USERS.student.name);
      });
    },
  );
});
```

Put it in `tests/ui/seed.spec.ts` (a second `describe` with its own `test.use`), or in
`tests/ui/seed-<state>.spec.ts` if the user wants a separate file.

## 4. Verify

```bash
npm run format && npm run lint && npm run typecheck
npx playwright test tests/ui/seed.spec.ts
```

Report the result honestly. If it fails, show the error and fix the cause before finishing.
