import { type SignUpData } from '@controllers/AuthController';
import { type ChapterData } from '@controllers/ChaptersController';
import { type CourseData } from '@controllers/CoursesController';
import { type FileData } from '@controllers/AttachmentsController';

/**
 * Random test data. Every test creates its own users and courses,
 * so values must not repeat between tests or between runs.
 */

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

/** Random Latin letters, e.g. getRandomString(6) → 'kQzTwa' */
export function getRandomString(length: number): string {
  let result = '';
  for (let i = 0; i < length; i++) {
    result += LETTERS.charAt(Math.floor(Math.random() * LETTERS.length));
  }
  return result;
}

/** Unique email, e.g. 'kQzTwa-1735384512345@dojo.test': the timestamp keeps it unique across runs */
export function getRandomEmail(): string {
  return `${getRandomString(6)}-${Date.now()}@dojo.test`;
}

/*
 * Whole objects with random fields, ready to send to the API.
 * Pass only the fields a test cares about: generateCourse({ published: false }).
 */

/** A course; published by default */
export function generateCourse(overrides: Partial<CourseData> = {}): CourseData {
  return {
    title: `Курс ${getRandomString(8)}`,
    description: `Опис ${getRandomString(12)}`,
    category: getRandomString(6).toLowerCase(),
    published: true,
    ...overrides,
  };
}

/** A chapter with notes; published by default */
export function generateChapter(overrides: Partial<ChapterData> = {}): Required<ChapterData> {
  return {
    title: `Розділ ${getRandomString(6)}`,
    notes: `Конспект ${getRandomString(12)}`,
    published: true,
    ...overrides,
  };
}

/** A small text file for a course */
export function generateFile(overrides: Partial<FileData> = {}): FileData {
  return {
    name: `notes-${getRandomString(6)}.txt`,
    mimeType: 'text/plain',
    content: `Матеріал курсу ${getRandomString(12)}`,
    ...overrides,
  };
}

/** Sign-up data for a new user. The app needs a name of 2+ characters and a password of 8+ */
export function generateUser(overrides: Partial<SignUpData> = {}): SignUpData {
  return {
    email: getRandomEmail(),
    name: `Користувач ${getRandomString(5)}`,
    password: `${getRandomString(10)}-2026!`,
    ...overrides,
  };
}
