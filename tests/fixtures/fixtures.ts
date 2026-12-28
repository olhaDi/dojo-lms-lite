import { test as base, expect, type PlaywrightWorkerArgs } from '@playwright/test';
import { ApiClient } from '@controllers/ApiClient';
import { requireStatus } from '@controllers/require-status';
import {
  AdminCoursePage,
  AdminCoursesPage,
  CoursePage,
  CoursesPage,
  DashboardPage,
  LearnPage,
  SignInPage,
} from '@pages';
import { ADMIN_STATE, STUDENT_STATE, BrowserSession } from '@utils';
import { generateUser } from '@data/data-generator';

/** A new student with their own signed-in API client */
export type Student = { id: string; email: string; name: string; api: ApiClient };

/** Registers a new student with random data; sign-up signs them in, so `api` has their session */
async function registerStudent(playwright: PlaywrightWorkerArgs['playwright']): Promise<Student> {
  const api = await ApiClient.create(playwright);
  const user = generateUser();
  const response = await requireStatus(await api.auth.signUp(user), 201);
  const { id } = (await response.json()).user as { id: string };
  return { id, email: user.email, name: user.name, api };
}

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

  /** A new student, registered and signed in through the API; deleted after the test */
  student: Student;
  /** A second new student, for tests that need two users */
  otherStudent: Student;
  /** API client without a session */
  guestApi: ApiClient;
};

/** Created once per worker and shared by all its tests */
type MyWorkerFixture = {
  /** API client signed in as admin, from the session saved by auth.setup.ts */
  adminApi: ApiClient;
  /** API client signed in as the demo student, from the saved session */
  studentApi: ApiClient;
};

const test = base.extend<MyFixture, MyWorkerFixture>({
  adminApi: [
    async ({ playwright }, use) => {
      const adminApi = await ApiClient.create(playwright, ADMIN_STATE);
      await use(adminApi);
      await adminApi.dispose();
    },
    { scope: 'worker' },
  ],
  studentApi: [
    async ({ playwright }, use) => {
      const studentApi = await ApiClient.create(playwright, STUDENT_STATE);
      await use(studentApi);
      await studentApi.dispose();
    },
    { scope: 'worker' },
  ],

  student: async ({ playwright, adminApi }, use) => {
    const student = await registerStudent(playwright);
    await use(student);
    // Deleting the user also deletes their sessions, enrollments and progress
    await adminApi.users.remove(student.id);
    await student.api.dispose();
  },
  otherStudent: async ({ playwright, adminApi }, use) => {
    const student = await registerStudent(playwright);
    await use(student);
    await adminApi.users.remove(student.id);
    await student.api.dispose();
  },
  guestApi: async ({ playwright }, use) => {
    const guestApi = await ApiClient.create(playwright);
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
