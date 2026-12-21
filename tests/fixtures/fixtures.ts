import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { CoursesPage } from '@pages/CoursesPage';
import { SignInPage } from '@pages/SignInPage';
import { DashboardPage } from '@pages/DashboardPage';
import { AdminCoursePage } from '@pages/AdminCoursePage';
import { AdminCoursesPage } from '@pages/AdminCoursesPage';
import { CoursePage } from '@pages/CoursePage';
import { LearnPage } from '@pages/LearnPage';
import { ADMIN_STATE, BASE_URL } from '@helpers/session';

type MyFixture = {
  coursesPage: CoursesPage;
  signInPage: SignInPage;
  dashboardPage: DashboardPage;
  adminCoursePage: AdminCoursePage;
  adminCoursesPage: AdminCoursesPage;
  coursePage: CoursePage;
  learnPage: LearnPage;
  /** Errors the page printed to the console or threw, collected during the test */
  consoleErrors: string[];
};

/** Created once per worker and shared by all its tests */
type MyWorkerFixture = {
  /** API client signed in as admin, from the session saved by auth.setup.ts */
  adminApi: APIRequestContext;
};

const test = base.extend<MyFixture, MyWorkerFixture>({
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
  coursesPage: async ({ page }, use) => {
    const coursesPage = new CoursesPage(page);
    await use(coursesPage);
  },
  signInPage: async ({ page }, use) => {
    const signInPage = new SignInPage(page);
    await use(signInPage);
  },
  dashboardPage: async ({ page }, use) => {
    const dashboardPage = new DashboardPage(page);
    await use(dashboardPage);
  },
  adminCoursePage: async ({ page }, use) => {
    const adminCoursePage = new AdminCoursePage(page);
    await use(adminCoursePage);
  },
  adminCoursesPage: async ({ page }, use) => {
    const adminCoursesPage = new AdminCoursesPage(page);
    await use(adminCoursesPage);
  },
  coursePage: async ({ page }, use) => {
    const coursePage = new CoursePage(page);
    await use(coursePage);
  },
  learnPage: async ({ page }, use) => {
    const learnPage = new LearnPage(page);
    await use(learnPage);
  },
});

export { test, expect };
