/**
 * Shared helpers for fixtures and tests: import them from '@utils'.
 * Files inside utils/ import each other directly (./session), and
 * controllers import '@utils/env', never this file, to avoid circular imports.
 */
export { BASE_URL } from './env';
export {
  getRandomEmail,
  getRandomString,
  generateCourse,
  generateChapter,
  generateFile,
  generateUser,
} from './data-generator';
export { requireStatus } from './require-status';
export { ADMIN_STATE, STUDENT_STATE, newApiClient, registerStudent, type Student } from './session';
export { BrowserSession } from './browser-session';
export { playerQuiz, type QuizCourse } from './quiz-helper';
