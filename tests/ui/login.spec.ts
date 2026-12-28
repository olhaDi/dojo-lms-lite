import { test, expect } from '@fixtures/fixtures';
import { USERS } from '@data/users';
import { generateUser } from '@data/data-generator';
import { MESSAGES } from '@data/messages';

/**
 * Sign-in form and signing in through the API.
 * Data-driven: the same test runs for each user in the table below.
 */

const validSignIns = [
  {
    id: 'AUTH-002',
    user: USERS.student,
    /** "Керування курсами" in the header: admins only */
    seesManageCourses: false,
  },
  {
    id: 'AUTH-003',
    user: USERS.admin,
    seesManageCourses: true,
  },
] as const;

test.describe('Login: sign-in form', () => {
  test(
    'AUTH-001 sign-in with a wrong email or password shows an error',
    { tag: ['@auth', '@regression'] },
    async ({ signInPage }) => {
      await test.step('1. submit an email and password nobody registered with', async () => {
        await signInPage.goto();
        const nobody = generateUser();
        await signInPage.signIn(nobody.email, nobody.password);
      });

      await test.step('2. the form shows the error', async () => {
        await expect(signInPage.errorMessage).toHaveText(MESSAGES.signIn.wrongCredentials);
      });
    },
  );

  for (const { id, user, seesManageCourses } of validSignIns) {
    test(
      `${id} sign-in with valid credentials as ${user.role} opens the dashboard`,
      { tag: ['@auth', '@smoke', `@${user.role}`] },
      async ({ signInPage, dashboardPage }) => {
        await test.step(`1. sign in as ${user.role} through the form`, async () => {
          await signInPage.goto();
          await signInPage.signIn(user.email, user.password);
        });

        await test.step('2. the header shows the user name', async () => {
          await expect(dashboardPage.header.userName).toHaveText(user.name);
        });

        await test.step('3. "Моє навчання" for everyone, "Керування курсами" for admins only', async () => {
          await expect(dashboardPage.header.myLearningLink).toBeVisible();
          await expect(dashboardPage.header.manageCoursesLink).toBeVisible({ visible: seesManageCourses });
        });
      },
    );
  }
});

test.describe('Login: through the API', () => {
  test(
    'AUTH-004 sign-in through the API puts the session cookie into the browser',
    { tag: ['@auth', '@regression', '@admin'] },
    async ({ browserSession, signInPage, dashboardPage }) => {
      await test.step('1. sign in as admin through the API', async () => {
        const response = await browserSession.signInViaApi(USERS.admin);
        expect(response.status()).toBe(200);
        expect(await browserSession.sessionCookie()).toBeDefined();
      });

      await test.step('2. the browser is signed in without the form', async () => {
        await signInPage.goto();
        await expect(dashboardPage.header.userName).toHaveText(USERS.admin.name);
        await expect(dashboardPage.header.manageCoursesLink).toBeVisible();
      });
    },
  );
});
