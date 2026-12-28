/**
 * Shared infrastructure for fixtures and tests: import it from '@utils'.
 * Files inside utils/ import each other directly (./env), and
 * controllers import '@utils/env', never this file, to avoid circular imports.
 */
export { BASE_URL, ADMIN_STATE, STUDENT_STATE } from './env';
export { BrowserSession, SESSION_COOKIE } from './browser-session';
