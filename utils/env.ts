import path from 'node:path';
import dotenv from 'dotenv';

/**
 * Settings from the environment, read in one place. Loads .env from the
 * project root first, so every importer sees the same values:
 * playwright.config.ts, controllers, fixtures and tests.
 */

/** The project root: paths below do not depend on the folder tests are started from */
const ROOT = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

/** Where the app runs. CI sets it to http://127.0.0.1:3000 */
export const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';

/** Saved sessions, written by tests/setup/auth.setup.ts (git-ignored) */
export const ADMIN_STATE = path.join(ROOT, 'playwright', '.auth', 'admin.json');
export const STUDENT_STATE = path.join(ROOT, 'playwright', '.auth', 'student.json');
