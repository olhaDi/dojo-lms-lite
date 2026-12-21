import { test, expect } from '@fixtures/fixtures';
import { getRandomEmail, getRandomString } from '@helpers/utils';

/**
 * Sign-in form and signing in through the API.
 * Data-driven: the same test runs for each user in the table below.
 */

const users = [
  {
    role: 'student',
    email: process.env.STUDENT_EMAIL ?? 'student@dojo.test',
    password: process.env.STUDENT_PASSWORD ?? 'Student-demo-2026!',
    userName: 'Студент',
    /** "Керування курсами" in the header: admins only */
    seesManageCourses: false,
  },
  {
    role: 'admin',
    email: process.env.ADMIN_EMAIL ?? 'admin@dojo.test',
    password: process.env.ADMIN_PASSWORD ?? 'Admin-demo-2026!',
    userName: 'Адміністратор',
    seesManageCourses: true,
  },
] as const;

const admin = users[1];

test.describe('Login: sign-in form', () => {
  test('sign-in with a wrong email or password shows an error', async ({ signInPage }) => {
    await test.step('submit an email and password nobody registered with', async () => {
      await signInPage.goto();
      await signInPage.signIn(getRandomEmail(), getRandomString(8));
    });

    await test.step('the form shows the error', async () => {
      await expect(signInPage.errorMessage).toHaveText('Неправильний email або пароль');
    });
  });

  for (const user of users) {
    test(`sign-in with valid credentials as ${user.role} opens the dashboard`, async ({
      signInPage,
      dashboardPage,
    }) => {
      await test.step(`sign in as ${user.role} through the form`, async () => {
        await signInPage.goto();
        await signInPage.signIn(user.email, user.password);
      });

      await test.step('the header shows the user name', async () => {
        await expect(dashboardPage.header.userName).toHaveText(user.userName);
      });

      await test.step('"Моє навчання" for everyone, "Керування курсами" for admins only', async () => {
        await expect(dashboardPage.header.myLearningLink).toBeVisible();
        await expect(dashboardPage.header.manageCoursesLink).toBeVisible({ visible: user.seesManageCourses });
      });
    });
  }
});

test.describe('Login: through the API', () => {
  test('sign-in through the API puts the session cookie into the browser', async ({
    browserSession,
    signInPage,
    dashboardPage,
  }) => {
    await test.step('sign in as admin through the API', async () => {
      const response = await browserSession.signInViaApi(admin.email, admin.password);
      expect(response.status()).toBe(200);
      expect(await browserSession.sessionCookie()).toBeDefined();
    });

    await test.step('the browser is signed in without the form', async () => {
      await signInPage.goto();
      await expect(dashboardPage.header.userName).toHaveText(admin.userName);
      await expect(dashboardPage.header.manageCoursesLink).toBeVisible();
    });
  });
});
