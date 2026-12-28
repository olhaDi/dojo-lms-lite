import path from 'node:path';
import dotenv from 'dotenv';

/**
 * Every environment variable the project uses, read in one place: the rest of
 * the code imports these constants and never reads process.env itself.
 * Values come from .env locally and from the workflow's env in CI;
 * the defaults match the app's .env.example.
 */

/** The project root: .env is found whatever folder the tests are started from */
const ROOT = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

/** Where the app runs. CI sets it to http://127.0.0.1:3000 */
export const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';

/** True on CI (GitHub Actions sets CI=true): retries, forbidOnly, the github reporter */
export const IS_CI = !!process.env.CI;

/** FAKER_SEED=<number> makes the generated test data the same on every run */
const fakerSeed = Number(process.env.FAKER_SEED || undefined);
export const FAKER_SEED = Number.isInteger(fakerSeed) ? fakerSeed : undefined;

/** Demo users created by the app's seed (ADMIN_* / STUDENT_* in .env) */
export const ADMIN_CREDENTIALS = {
  email: process.env.ADMIN_EMAIL ?? 'admin@dojo.test',
  password: process.env.ADMIN_PASSWORD ?? 'Admin-demo-2026!',
};
export const STUDENT_CREDENTIALS = {
  email: process.env.STUDENT_EMAIL ?? 'student@dojo.test',
  password: process.env.STUDENT_PASSWORD ?? 'Student-demo-2026!',
};
