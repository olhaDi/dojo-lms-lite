import {
  expect,
  type APIRequestContext,
  type Page,
  type PlaywrightWorkerArgs,
} from '@playwright/test';
import { createUser } from './api-helper';
import { getRandomEmail, getRandomString } from './utils';

export const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';

/** Saved sessions, written by tests/auth.setup.ts (git-ignored) */
export const ADMIN_STATE = 'playwright/.auth/admin.json';
export const STUDENT_STATE = 'playwright/.auth/student.json';

export type Student = { email: string; name: string; api: APIRequestContext };

/**
 * Registers a new student in its own API context.
 * Sign-up signs them in, so `api` already has their session.
 * Call student.api.dispose() when the test is done.
 */
export async function registerStudent(
  playwright: PlaywrightWorkerArgs['playwright'],
): Promise<Student> {
  const api = await playwright.request.newContext({ baseURL: BASE_URL });
  const student = {
    email: getRandomEmail(),
    name: `Студент ${getRandomString(5)}`,
    api,
  };
  const response = await createUser(api, student.email, student.name, 'Student-pass-2026!');
  expect(response.status()).toBe(201);
  return student;
}

/**
 * Signs the browser in with the session of an API context, without a new sign-in
 * (each sign-in counts towards the app's limit of 20 per 15 minutes per email).
 */
export async function useSession(page: Page, api: APIRequestContext) {
  const { cookies } = await api.storageState();
  await page.context().clearCookies();
  await page.context().addCookies(cookies);
}
