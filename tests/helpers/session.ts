import { type PlaywrightWorkerArgs } from '@playwright/test';
import { ApiClient } from '@controllers/ApiClient';
import { getRandomEmail, getRandomString } from './utils';
import { requireStatus } from './require-status';

export const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';

/** Saved sessions, written by tests/setup/auth.setup.ts (git-ignored) */
export const ADMIN_STATE = 'playwright/.auth/admin.json';
export const STUDENT_STATE = 'playwright/.auth/student.json';

export type Student = { id: string; email: string; name: string; api: ApiClient };

/** API client in a new request context; storageState signs it in with a saved session */
export async function newApiClient(
  playwright: PlaywrightWorkerArgs['playwright'],
  storageState?: string,
): Promise<ApiClient> {
  return new ApiClient(await playwright.request.newContext({ baseURL: BASE_URL, storageState }));
}

/**
 * Registers a new student in its own API client.
 * Sign-up signs them in, so `api` already has their session.
 * Used by the `student` fixture, which deletes the user and disposes the client after the test.
 */
export async function registerStudent(
  playwright: PlaywrightWorkerArgs['playwright'],
): Promise<Student> {
  const api = await newApiClient(playwright);
  const email = getRandomEmail();
  const name = `Студент ${getRandomString(5)}`;
  const response = await requireStatus(
    await api.auth.signUp({ email, name, password: 'Student-pass-2026!' }),
    201,
  );
  const { id } = (await response.json()).user as { id: string };
  return { id, email, name, api };
}
