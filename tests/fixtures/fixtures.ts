import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { CoursesPage } from '@pages/CoursesPage';
import { SignInPage } from '@pages/SignInPage';
import { DashboardPage } from '@pages/DashboardPage';
import { AdminCoursePage } from '@pages/AdminCoursePage';
import { AdminCoursesPage } from '@pages/AdminCoursesPage';
import { CoursePage } from '@pages/CoursePage';
import { LearnPage } from '@pages/LearnPage';
import { ADMIN_STATE, BASE_URL, STUDENT_STATE, registerStudent, type Student } from '@helpers/session';
import { BrowserSession } from '@helpers/browser-session';

type MyFixture = {
  // Page objects
  coursesPage: CoursesPage;
  signInPage: SignInPage;
  dashboardPage: DashboardPage;
  adminCoursePage: AdminCoursePage;
  adminCoursesPage: AdminCoursesPage;
  coursePage: CoursePage;
  learnPage: LearnPage;

  /** The browser's session cookie: sign in without the form, inspect the cookie */
  browserSession: BrowserSession;
  /** Errors the page printed to the console or threw, collected during the test */
  consoleErrors: string[];

  /** A new student, registered and signed in through the API */
  student: Student;
  /** A second new student, for tests that need two users */
  otherStudent: Student;
  /** API client without a session */
  guestApi: APIRequestContext;
};

/** Created once per worker and shared by all its tests */
type MyWorkerFixture = {
  /** API client signed in as admin, from the session saved by auth.setup.ts */
  adminApi: APIRequestContext;
  /** API client signed in as the demo student, from the saved session */
  studentApi: APIRequestContext;
};

const test = base.extend<MyFixture, MyWorkerFixture>({
  adminApi: [
    async ({ playwright }, use) => {
      const adminApi = await playwright.request.newContext({
        baseURL: BASE_URL,
        storageState: ADMIN_STATE,
      });
      await use(adminApi);
      await adminApi.dispose();
    },
    { scope: 'worker' },
  ],
  studentApi: [
    async ({ playwright }, use) => {
      const studentApi = await playwright.request.newContext({
        baseURL: BASE_URL,
        storageState: STUDENT_STATE,
      });
      await use(studentApi);
      await studentApi.dispose();
    },
    { scope: 'worker' },
  ],

  student: async ({ playwright }, use) => {
    const student = await registerStudent(playwright);
    await use(student);
    await student.api.dispose();
  },
  otherStudent: async ({ playwright }, use) => {
    const student = await registerStudent(playwright);
    await use(student);
    await student.api.dispose();
  },
  guestApi: async ({ playwright }, use) => {
    const guestApi = await playwright.request.newContext({ baseURL: BASE_URL });
    await use(guestApi);
    await guestApi.dispose();
  },

  browserSession: async ({ page }, use) => {
    await use(new BrowserSession(page));
  },
  consoleErrors: async ({ page }, use) => {
    const errors: string[] = [];
    // console.error(...) in the page, and failed resource loads (e.g. 404, 500)
    page.on('console', (message) => {
      if (message.type() === 'error') {
        errors.push(`console.error: ${message.text()} (${message.location().url})`);
      }
    });
    // An exception that no code in the page caught
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    await use(errors);
  },

  coursesPage: async ({ page }, use) => {
    await use(new CoursesPage(page));
  },
  signInPage: async ({ page }, use) => {
    await use(new SignInPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  adminCoursePage: async ({ page }, use) => {
    await use(new AdminCoursePage(page));
  },
  adminCoursesPage: async ({ page }, use) => {
    await use(new AdminCoursesPage(page));
  },
  coursePage: async ({ page }, use) => {
    await use(new CoursePage(page));
  },
  learnPage: async ({ page }, use) => {
    await use(new LearnPage(page));
  },
});

export { test, expect };
