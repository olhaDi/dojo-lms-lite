import { expect } from '@playwright/test';
import { test } from './fixtures/fixtures';
import { signInViaApiAsAdmin } from './helpers/api-helper';
import { getRandomEmail, getRandomString } from './helpers/utils';

const users = [
  {
    role: 'student',
    email: process.env.STUDENT_EMAIL?.toString() ?? 'student@dojo.test',
    password: process.env.STUDENT_PASSWORD?.toString() ?? 'Student-demo-2026!',
    userName: 'Студент',
    myLearningLinkVisible: true,
    manageCoursesLinkVisible: false,
  },
  {
    role: 'admin',
    email: process.env.ADMIN_EMAIL?.toString() ?? 'admin@dojo.test',
    password: process.env.ADMIN_PASSWORD?.toString() ?? 'Admin-demo-2026!',
    userName: 'Адміністратор',
    myLearningLinkVisible: false,
    manageCoursesLinkVisible: true,
  },
];

test('Error email or password', async ({ signInPage }) => {
  await signInPage.goto();
  await signInPage.signIn(getRandomEmail(), getRandomString(8));

  await expect(signInPage.errorMessage).toHaveText(
    'Неправильний email або пароль',
  );
});

for (const user of users) {
  test(
    'Login with valid credentials as a ' + user.role,
    async ({ signInPage, dashboardPage }) => {
      await signInPage.goto();

      await signInPage.signIn(user.email, user.password);
      await expect(dashboardPage.header.userName).toHaveText(user.userName);
      if (user.role === 'student') {
        await expect(dashboardPage.header.myLearningLink).toBeVisible();
      } else if (user.role === 'admin') {
        await expect(dashboardPage.header.manageCoursesLink).toBeVisible();
      }
    },
  );
}

test('Login with сookies', async ({ signInPage, dashboardPage }) => {
  await signInViaApiAsAdmin(signInPage.page.request);
  await signInPage.goto();
  await expect(dashboardPage.header.userName).toHaveText(
    users.find((u) => u.role === 'admin')!.userName,
  );
  await expect(dashboardPage.header.manageCoursesLink).toBeVisible();
});
