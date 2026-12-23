import { type PlaywrightWorkerArgs } from '@playwright/test';
import { ApiClient } from '@controllers/ApiClient';
import { getRandomEmail, getRandomString } from './utils';
import { requireStatus } from './require-status';

export const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';

/** Saved sessions, written by tests/setup/auth.setup.ts (git-ignored) */
export const ADMIN_STATE = 'playwright/.auth/admin.json';
export const STUDENT_STATE = 'playwright/.auth/student.json';

export type Student = { email: string; name: string; api: ApiClient };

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
 * Used by the `student` fixture, which also disposes the client.
 */
export async function registerStudent(
  playwright: PlaywrightWorkerArgs['playwright'],
): Promise<Student> {
  const api = await newApiClient(playwright);
  const student = {
    email: getRandomEmail(),
    name: `Студент ${getRandomString(5)}`,
    api,
  };
  await requireStatus(await api.auth.signUp({ email: student.email, name: student.name, password: 'Student-pass-2026!' }), 201);
  return student;
}
