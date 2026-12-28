import { test as base, expect, type PlaywrightWorkerArgs } from '@playwright/test';
import { ApiClient } from '@controllers/ApiClient';
import { type AuthResponse, type SignUpData } from '@controllers/AuthController';
import { requireJson, requireStatus } from '@controllers/require-status';
import {
  AdminCoursePage,
  AdminCoursesPage,
  CoursePage,
  CoursesPage,
  DashboardPage,
  LearnPage,
  SignInPage,
  SignUpPage,
} from '@pages';
import { BrowserSession } from './browser-session';
import { generateUser } from '@data/data-generator';
import { USERS } from '@data/users';

/** A new student with their own signed-in API client */
export type Student = { id: string; email: string; name: string; api: ApiClient };

/** Registers a new student with random data; sign-up signs them in, so `api` has their session */
async function registerStudent(playwright: PlaywrightWorkerArgs['playwright']): Promise<Student> {
  const api = await ApiClient.create(playwright);
  const user = generateUser();
  const { id } = (await requireJson<AuthResponse>(api.auth.signUp(user), 201)).user;
  return { id, email: user.email, name: user.name, api };
}

/** A demo user from the app's seed: 'admin' or 'student' */
export type Role = keyof typeof USERS;

/** Signed-in sessions of the demo users, shared by all tests of a worker */
type AuthSessions = {
  /** API client signed in as the user; signs in on the first call only */
  api(role: Role): Promise<ApiClient>;
};

type MyOptions = {
  /**
   * Opens the browser already signed in as a demo user, without the sign-in form:
   * test.use({ signedInAs: 'student' }). null (the default) is a guest.
   */
  signedInAs: Role | null;
};

type MyFixture = {
  // Page objects
  coursesPage: CoursesPage;
  signInPage: SignInPage;
  signUpPage: SignUpPage;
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
  /**
   * Data for a user the test registers itself, e.g. through the sign-up form.
   * Deleted after the test if the registration went through.
   */
  unregisteredUser: SignUpData;
};

/** Created once per worker and shared by all its tests */
type MyWorkerFixture = {
  /** Demo users' sessions: each one signs in through the API once per worker */
  authSessions: AuthSessions;
  /** API client signed in as the demo admin */
  adminApi: ApiClient;
  /** API client signed in as the demo student */
  studentApi: ApiClient;
};

const test = base.extend<MyOptions & MyFixture, MyWorkerFixture>({
  /*
   * Authorization. The app allows 20 sign-ins per 15 minutes per email, so a demo
   * user signs in once per worker, and only when a test needs that user.
   */
  authSessions: [
    async ({ playwright }, use) => {
      const clients = new Map<Role, Promise<ApiClient>>();
      const signIn = async (role: Role) => {
        const api = await ApiClient.create(playwright);
        await requireStatus(api.auth.signIn(USERS[role]), 200);
        return api;
      };
      await use({
        api(role) {
          // Keep the promise, not the client: two tests asking at once still sign in once
          const client = clients.get(role) ?? signIn(role);
          clients.set(role, client);
          return client;
        },
      });
      for (const client of clients.values()) {
        await (await client).dispose();
      }
    },
    { scope: 'worker' },
  ],
  adminApi: [async ({ authSessions }, use) => use(await authSessions.api('admin')), { scope: 'worker' }],
  studentApi: [async ({ authSessions }, use) => use(await authSessions.api('student')), { scope: 'worker' }],

  signedInAs: [null, { option: true }],
  /** Playwright's own storageState option: filled with the demo user's cookies when signedInAs is set */
  storageState: async ({ signedInAs, authSessions, storageState }, use) => {
    const api = signedInAs ? await authSessions.api(signedInAs) : undefined;
    await use(api ? await api.request.storageState() : storageState);
  },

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
  unregisteredUser: async ({ guestApi, adminApi }, use) => {
    const user = generateUser();
    await use(user);
    // There is no API to find a user by email, so sign in as them to learn the id.
    // 401 means the test did not register them: nothing to delete.
    const response = await guestApi.auth.signIn(user);
    if (response.ok()) {
      const { id } = ((await response.json()) as AuthResponse).user;
      await adminApi.users.remove(id);
    }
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
  signUpPage: async ({ page }, use) => {
    await use(new SignUpPage(page));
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
