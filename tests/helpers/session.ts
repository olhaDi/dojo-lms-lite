import { type APIRequestContext, type PlaywrightWorkerArgs } from '@playwright/test';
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
 * Used by the `student` fixture, which also disposes the context.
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
  if (response.status() !== 201) {
    throw new Error(`Sign-up failed: ${response.status()} ${await response.text()}`);
  }
  return student;
}
