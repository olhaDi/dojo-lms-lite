import { test as base, expect } from '@fixtures/fixtures';
import { requireStatus } from '@helpers/require-status';
import { getRandomEmail, getRandomString } from '@helpers/utils';

/** Registration and keeping the session after a page reload. */

type NewUser = { email: string; name: string; password: string };

const test = base.extend<{ newUser: NewUser }>({
  /** A user registered through the API before the test and deleted after it */
  newUser: async ({ guestApi, adminApi }, use) => {
    const user = {
      email: getRandomEmail(),
      name: getRandomString(6),
      password: getRandomString(8),
    };
    const response = await requireStatus(await guestApi.auth.signUp(user), 201);
    const { id } = (await response.json()).user as { id: string };
    await use(user);
    await adminApi.users.remove(id);
  },
});

test.describe('Sign-up', () => {
  test(
    'REG-001 user registered through the API can sign in through the form',
    { tag: ['@registration', '@smoke'] },
    async ({ newUser, coursesPage, signInPage, dashboardPage }) => {
      await test.step('1. open the sign-in form from the header', async () => {
        await coursesPage.goto();
        await coursesPage.header.goToSignIn();
      });

      await test.step('2. sign in with the new account', async () => {
        await signInPage.signIn(newUser.email, newUser.password);
      });

      await test.step('3. the dashboard greets the new user', async () => {
        await expect(dashboardPage.heading).toBeVisible();
        await expect(dashboardPage.header.userName).toHaveText(newUser.name);
      });
    },
  );

  test(
    'REG-002 signed-in user stays signed in after a page reload',
    { tag: ['@registration', '@regression'] },
    async ({ newUser, coursesPage, signInPage, dashboardPage }) => {
      await test.step('1. sign in through the form', async () => {
        await coursesPage.goto();
        await coursesPage.header.goToSignIn();
        await signInPage.signIn(newUser.email, newUser.password);
        // Wait until the dashboard is open, otherwise reload() interrupts the sign-in request
        await expect(dashboardPage.heading).toBeVisible();
      });

      await test.step('2. reload the page', async () => {
        await dashboardPage.reload();
      });

      await test.step('3. still signed in', async () => {
        await expect(dashboardPage.heading).toBeVisible();
        await expect(dashboardPage.header.userName).toHaveText(newUser.name);
      });
    },
  );
});
