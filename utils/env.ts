import path from 'node:path';
import dotenv from 'dotenv';

/**
 * Settings from the environment, read in one place. Loads .env from the
 * project root first, so every importer sees the same values:
 * playwright.config.ts, controllers, fixtures and helpers.
 */
dotenv.config({ path: path.resolve(__dirname, '..', '.env'), quiet: true });

/** Where the app runs. CI sets it to http://127.0.0.1:3000 */
export const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';
