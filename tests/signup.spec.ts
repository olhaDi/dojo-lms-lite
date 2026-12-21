import { test, expect } from '@fixtures/fixtures';
import { createUser } from '@helpers/api-helper';
import { getRandomEmail, getRandomString } from '@helpers/utils';

/** Registration and keeping the session after a page reload. */

/** A user registered through the API in beforeEach */
const user = { email: '', name: '', password: '' };

test.beforeEach(async ({ guestApi }) => {
  user.email = getRandomEmail();
  user.name = getRandomString(6);
  user.password = getRandomString(8);
  const response = await createUser(guestApi, user.email, user.name, user.password);
  expect(response.status()).toBe(201);
});

test.describe('Sign-up', () => {
  test('user registered through the API can sign in through the form', async ({
    coursesPage,
    signInPage,
    dashboardPage,
  }) => {
    await test.step('open the sign-in form from the header', async () => {
      await coursesPage.goto();
      await coursesPage.header.goToSignIn();
    });

    await test.step('sign in with the new account', async () => {
      await signInPage.signIn(user.email, user.password);
    });

    await test.step('the dashboard greets the new user', async () => {
      await expect(dashboardPage.heading).toBeVisible();
      await expect(dashboardPage.header.userName).toHaveText(user.name);
    });
  });

  test('signed-in user stays signed in after a page reload', async ({
    coursesPage,
    signInPage,
    dashboardPage,
  }) => {
    await test.step('sign in through the form', async () => {
      await coursesPage.goto();
      await coursesPage.header.goToSignIn();
      await signInPage.signIn(user.email, user.password);
      // Wait until the dashboard is open, otherwise reload() interrupts the sign-in request
      await expect(dashboardPage.heading).toBeVisible();
    });

    await test.step('reload the page', async () => {
      await dashboardPage.reload();
    });

    await test.step('still signed in', async () => {
      await expect(dashboardPage.heading).toBeVisible();
      await expect(dashboardPage.header.userName).toHaveText(user.name);
    });
  });
});
