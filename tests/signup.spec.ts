import { test, expect } from './fixtures/fixtures';
import { createUser } from './helpers/api-helper';
import { getRandomEmail, getRandomString } from './helpers/utils';

test('Signup with valid credentials', async ({
  coursesPage,
  signInPage,
  dashboardPage,
  request,
}) => {
  const email = getRandomEmail();
  const name = getRandomString(6);
  const password = getRandomString(8);

  const response = await createUser(request, email, name, password);
  expect(response.status()).toBe(201);

  await coursesPage.goto();
  await coursesPage.header.goToSignIn();
  await signInPage.signIn(email, password);

  await expect(dashboardPage.heading).toBeVisible();
  await expect(dashboardPage.header.userName).toHaveText(name);
});

test('Session is maintained after refresh', async ({
  coursesPage,
  signInPage,
  dashboardPage,
  request,
}) => {
  const email = getRandomEmail();
  const name = getRandomString(6);
  const password = getRandomString(8);

  const response = await createUser(request, email, name, password);
  expect(response.status()).toBe(201);

  await coursesPage.goto();
  await coursesPage.header.goToSignIn();
  await signInPage.signIn(email, password);
  // Wait until sign-in has finished and the dashboard is open, otherwise
  // reload() interrupts the sign-in request and we stay on /sign-in
  await expect(dashboardPage.heading).toBeVisible();

  await dashboardPage.reload();
  console.log(await dashboardPage.heading.textContent());

  // Still signed in after the reload
  await expect(dashboardPage.heading).toBeVisible();
  await expect(dashboardPage.header.userName).toHaveText(name);
});
