# dojo-lms-lite

Playwright end-to-end and API tests for [Dojo LMS Lite](https://github.com/qa-senpai/dojo.lms.lite), a small learning platform: course catalog, enrollment, lessons, quizzes and an admin area.

The app lives in its own repository. This one holds only the tests and talks to the app over the browser and HTTP.

**Stack:** Playwright Test, TypeScript, Faker, ESLint, Prettier, GitHub Actions.

## Quick start

You need Node.js 22.17 or later.

**1. Start the app** (in a separate folder):

```bash
git clone https://github.com/qa-senpai/dojo.lms.lite.git
cd dojo.lms.lite
cp .env.example .env
npm install
npm run db:seed   # creates the demo admin and student
npm run dev       # http://localhost:3000
```

**2. Run the tests** (in this repository):

```bash
npm install
npx playwright install chromium
cp .env.example .env   # optional: the defaults match the app's demo users
npm test
```

## Scripts

| Command                           | What it does                                          |
| --------------------------------- | ----------------------------------------------------- |
| `npm test`                        | all tests                                             |
| `npm run test:ui`                 | browser tests only (`tests/ui`)                       |
| `npm run test:api`                | API tests only (`tests/api`)                          |
| `npm run test:smoke`              | tests tagged `@smoke`                                 |
| `npm run test:regression`         | tests tagged `@regression`                            |
| `npm run test:ui-mode`            | Playwright UI mode, to run and debug tests one by one |
| `npm run test:report`             | opens the last HTML report                            |
| `npm run lint` / `lint:fix`       | ESLint                                                |
| `npm run format` / `format:check` | Prettier                                              |
| `npm run typecheck`               | TypeScript without building                           |

Run one file or one test: `npx playwright test tests/ui/login.spec.ts`, `npx playwright test -g "AUTH-004"`.

## Environment variables

All variables are optional; the defaults are in [config/env.ts](config/env.ts), the only file that reads `process.env`. Copy [.env.example](.env.example) to `.env` to change them.

| Variable                            | Default                 | Used for                                                                                        |
| ----------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------- |
| `BASE_URL`                          | `http://localhost:3000` | where the app runs                                                                              |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`     | the app's demo admin    | signing in as admin                                                                             |
| `STUDENT_EMAIL`, `STUDENT_PASSWORD` | the app's demo student  | signing in as the demo student                                                                  |
| `FAKER_SEED`                        | not set                 | a number makes the generated data repeat, e.g. to reproduce a failure: `FAKER_SEED=42 npm test` |
| `CI`                                | set by GitHub Actions   | retries, `forbidOnly`, the GitHub reporter                                                      |

## Project structure

```
config/env.ts        environment variables and their defaults
controllers/         API layer: one controller per resource, ApiClient groups them
pages/               UI layer: page objects, locators and components
  components/        parts shared by pages: Header, StudentsPanel, ExerciseCard, ConfirmDialog
tests/
  data/              test data: demo users, quiz, UI texts, Faker generators
  fixtures/          fixtures: page objects, API clients, sign-in, courses for tests
  ui/                browser tests
  api/               HTTP API tests, no browser
```

## How the tests are built

- **Page objects** hold public locators and actions, and never call `expect()`: assertions stay in the tests. Locators are found by role, label or text, not by CSS classes. Each page is split into a `…Locators` class and a `…Page` class with actions; complex pages are composed from components.
- **API controllers** wrap the endpoints of one resource each (`courses`, `chapters`, `students`, …). They return the raw `APIResponse`; `BaseController` adds the `Origin` header the app requires.
- **Fixtures** give each test what it needs, ready to use: page objects, API clients (`adminApi`, `studentApi`, `guestApi`), a new `student`, courses with chapters, files and quizzes. Tests contain no `new`, loops, conditions or locators.
- **Sign-in** goes through the API, not the form. The `authSessions` worker fixture signs a demo user in once per worker (the app allows 20 sign-ins per 15 minutes per email); `test.use({ signedInAs: 'admin' })` opens the browser already signed in. Only the tests of the sign-in form itself fill it in.
- **Clean-up:** every user and course a test creates is deleted after the test, even when it fails. A test that creates a course through the UI passes its id to `removeCourseAfterTest`; a test that registers through the form uses `unregisteredUser`, which deletes the account afterwards.
- **Test data** is random (Faker, Ukrainian names) so tests never collide; UI texts the tests expect are in [tests/data/messages.ts](tests/data/messages.ts).

## Test names and tags

Every test starts with an ID: `<AREA>-<NNN>`, e.g. `ACCESS-006`, `QUIZ-010`. Tags:

- feature: `@auth`, `@registration`, `@access`, `@files`, `@quiz`, `@courses`, `@roles`, `@console`, `@seed`
- level: `@smoke` (main paths) or `@regression`
- role: `@admin`, `@student`

Run by tag: `npx playwright test --grep @access`.

## Generating tests with agents

[.claude/agents](.claude/agents) has a planner, a generator and a healer that drive the browser with `playwright-cli`. They start from the seed [tests/ui/seed.spec.ts](tests/ui/seed.spec.ts) (the admin signed in on the dashboard):

```bash
PLAYWRIGHT_HTML_OPEN=never npx playwright test tests/ui/seed.spec.ts --debug=cli
```

## CI

[.github/workflows/playwright.yml](.github/workflows/playwright.yml) runs on every push and pull request to `main`:

1. **lint**: Prettier, ESLint and TypeScript.
2. **test**: checks out the app at the commit pinned in `APP_REF` (update it to test a newer app version), builds and seeds it, starts it on `127.0.0.1:3000` and runs all tests. npm packages, the Next.js build cache and the Playwright browser are cached between runs. The HTML report is uploaded as the `playwright-report` artifact.

Tests run in one worker: the app limits sign-ins and concurrent password hashing, so parallel runs would fail with 429.
