import { test as base, expect } from '@fixtures/fixtures';
import { requireJson } from '@controllers/require-status';
import { type AuthResponse } from '@controllers/AuthController';
import { generateUser } from '@data/data-generator';
import { MESSAGES } from '@data/messages';

/** Registration: the sign-up form, and keeping the session after a page reload. */

type NewUser = { email: string; name: string; password: string };

const test = base.extend<{ newUser: NewUser }>({
  /** A user registered through the API before the test and deleted after it */
  newUser: async ({ guestApi, adminApi }, use) => {
    const user = generateUser();
    const { id } = (await requireJson<AuthResponse>(guestApi.auth.signUp(user), 201)).user;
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

test.describe('Sign-up form', () => {
  test(
    'REG-003 guest signs up through the form and lands on the dashboard signed in',
    { tag: ['@registration', '@smoke'] },
    async ({ unregisteredUser, coursesPage, signUpPage, dashboardPage }) => {
      await test.step('1. open the sign-up form from the header', async () => {
        await coursesPage.goto();
        await coursesPage.header.goToSignUp();
        await expect(signUpPage.heading).toBeVisible();
      });

      await test.step('2. fill in name, email and password', async () => {
        await signUpPage.signUp(unregisteredUser);
      });

      await test.step('3. the dashboard greets the new user, who is a student', async () => {
        await expect(dashboardPage.heading).toBeVisible();
        await expect(dashboardPage.header.userName).toHaveText(unregisteredUser.name);
        await expect(dashboardPage.header.manageCoursesLink).toBeHidden();
      });
    },
  );

  test(
    'REG-004 signing up with an email that is already registered shows an error',
    { tag: ['@registration', '@regression'] },
    async ({ newUser, signUpPage }) => {
      await test.step('1. fill in the form with the email of an existing user', async () => {
        await signUpPage.goto();
        await signUpPage.signUp(generateUser({ email: newUser.email }));
      });

      await test.step('2. the form shows the error and stays open', async () => {
        await expect(signUpPage.errorMessage).toHaveText(MESSAGES.signUp.emailTaken);
        await expect(signUpPage.heading).toBeVisible();
      });
    },
  );

  test(
    'REG-005 password shorter than 8 characters is stopped by the form',
    { tag: ['@registration', '@regression'] },
    async ({ unregisteredUser, signUpPage }) => {
      await test.step('1. fill in the form with a 7-character password', async () => {
        await signUpPage.goto();
        await signUpPage.signUp({ ...unregisteredUser, password: 'Short-1' });
      });

      await test.step('2. the password field is invalid and the form stays open', async () => {
        expect(await signUpPage.isValid(signUpPage.passwordInput)).toBe(false);
        await expect(signUpPage.heading).toBeVisible();
        await expect(signUpPage.errorMessage).toBeHidden();
      });
    },
  );
});
