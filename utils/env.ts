import path from 'node:path';
import dotenv from 'dotenv';

/**
 * Settings from the environment, read in one place. Loads .env from the
 * project root first, so every importer sees the same values:
 * playwright.config.ts, controllers, fixtures and tests.
 */

/** The project root: .env is found whatever folder the tests are started from */
const ROOT = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

/** Where the app runs. CI sets it to http://127.0.0.1:3000 */
export const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';
