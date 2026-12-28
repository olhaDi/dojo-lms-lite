---
name: page-object-creator
description: Create or extend a page object or a page component for the Dojo LMS Lite Playwright project in this repo. Use when the user asks for a new page class, a new component (panel, card, dialog), new page methods, or locators for a page under pages/.
---

# Page Object creator

Create page objects that follow the conventions already used in `pages/`. Read the reference examples in this
skill's folder before writing anything, and match their style:

- `references/ExamplePageLocators.md`: the locators class
- `references/ExamplePage.md`: the page class built on it, its fixture, and a test that uses it
- `references/ExampleComponent.md`: a component (panel, card, dialog) that a page is composed of

They are templates, not code that runs. In a real file the imports are `./BasePage`, `./<Name>Locators`,
`./components/<Name>`.

## Design rules of this project (do not break them)

- **expect() lives only in tests.** Page objects hold locators and actions, never assertions and never
  `expect` imports. So that tests can assert, **locators are public**: `readonly` fields of type `Locator`.
- **Tests are high-level.** A test must not use `page`, `locator()`, `getBy…`, `.click()`/`.fill()` on a
  locator, `new`, `if`, `for` or `console.log`. Everything a test would need `page` for (network capture, `route`
  mocks, downloads, dialogs, `evaluate`) goes into a page object method that returns plain data the test checks.
- **Composition for complex pages.** A part of a page with its own controls (a panel, a repeated card, the
  header, a `confirm()` window) is a class in `pages/components/` and a `readonly` field of the page
  (`adminCoursePage.students`, `learnPage.exercise(title)`, `coursePage.header`).

## File layout

A page is two files in `pages/`:

- `<Name>Locators.ts` extends `BasePage` and holds the locators only.
- `<Name>Page.ts` extends `<Name>Locators`, adds `header: Header`, the components, `goto()` and the actions.

`BasePage` (`pages/BasePage.ts`) gives `page`, `main` (the `<main>` element), `reload()` and `openPath(path)`.

A component is one file in `pages/components/<Name>.ts`. It gets its root `Locator` (and the `Page` only if it
needs one, e.g. for dialogs) in the constructor and scopes every locator to that root.

## Locators

- The app has **no `data-test` attributes**: do not use `getByTestId`. Use `getByRole`, then `getByLabel`, then
  `getByText`. Cards are `getByRole('article')`, list rows `getByRole('listitem')`, side panels
  `getByRole('complementary')`. No styling classes (`.card`, `.panel`, `.badge`): they change with the design.
  CSS only when an element has no role, label or text to find it by (e.g. `.username` in the header), with a comment why.
- The UI is in Ukrainian: copy names exactly from the live page and pass `exact: true` when a shorter text
  could also match.
- Scope to `this.main` from BasePage (never a new `page.locator('main')`), or to the panel/component root: the header repeats links such as "Увійти" and "Курси",
  and Next.js adds a hidden `role="alert"` outside `<main>`.
- Panels on admin pages: `<section>` has no accessible name, so take the innermost `section` that has the `h2`
  with the panel title: `.filter({ has: heading }).filter({ hasNot: page.locator('section') })`, then scope inside it.
- Name locators after the element and its kind: `emailInput`, `enrollButton`, `studentsHeading`, `fileLinks`.
- Locators that depend on a value (a course title, an email) are methods, not fields: keep the list locator as a
  field and narrow it (`courseCard(title)`, `item(email)`).
- Add a short `/** … */` comment when a locator needs context (what text it has, when it is visible).

## Methods

- Name methods for what the user does: `enroll()`, `startLearning()`, `signIn(email, password)`,
  `openExercises()`, `students.add(email)`. Every click a test needs is a method.
- `goto(...)` takes the ids the URL needs; the base URL comes from `playwright.config.ts`.
- Methods that only act return `Promise<void>`. Methods that capture something return plain data:
  `downloadFile(name)` → `{ fileName, content }`, `enrollAndCaptureResponse()` → `{ method, status, body }`,
  `ConfirmDialog.handle()` → the dialog text.
- Start `waitForResponse` / `waitForRequest` / `waitForEvent` **before** the action that triggers them.
- `if` belongs here (optional form fields, accept or dismiss), not in tests.
- Never use `waitForTimeout` or `networkidle`. No `console.log`.

## Data

- Demo users come from `tests/data/users.ts` (`USERS.admin`, `USERS.student`, credentials from `.env`).
  Pass them into page methods from the tests; never hard-code credentials in a page object.

## Workflow

1. Look at the live page first with `playwright-cli` (see `.claude/skills/playwright-cli/SKILL.md`):
   `snapshot` shows roles and accessible names; `playwright-cli --raw generate-locator <ref>` gives a locator.
   The app must be running (http://localhost:3000).
2. Write the locators class, then the page class (or the component).
3. Register a new page as a fixture in `tests/fixtures/fixtures.ts` in the same change: add it to `MyFixture`
   and add `<name>Page: async ({ page }, use) => { await use(new <Name>Page(page)); }`.
   Tests get page objects only from fixtures, never with `new <Name>Page(page)`.
   Components are not fixtures: the page creates them.
4. Outside `pages/`, import with the tsconfig aliases: `@pages/…`, `@fixtures/fixtures`, `@config/env`, `@data/…`.
5. Run `npm run lint` and `npm run typecheck` and fix what they report.
6. If a test uses the page, run `npx playwright test <file>` and report the result. If no test uses it yet,
   say that its locators are unchecked against the live app.
7. Do not edit tests, config or other pages unless the user asked for it. Adding the fixture in step 3 is always
   part of the task.
