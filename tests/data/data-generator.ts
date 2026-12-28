import { faker as fakerEN, fakerUK } from '@faker-js/faker';
import { FAKER_SEED } from '@config/env';
import { type SignUpData } from '@controllers/AuthController';
import { type ChapterData } from '@controllers/ChaptersController';
import { type CourseData } from '@controllers/CoursesController';
import { type FileData } from '@controllers/AttachmentsController';

/**
 * Random test data, made with Faker (https://fakerjs.dev).
 * Every test creates its own users and courses, so values that must be
 * unique (emails, titles) get a random suffix or a timestamp.
 *
 * fakerUK gives Ukrainian names; it has no texts for courses, so for
 * those it falls back to English data. fakerEN is used for usernames
 * and passwords: they must be plain ASCII.
 *
 * Set FAKER_SEED=<number> to get the same data on every run, e.g. to
 * repeat a failure: FAKER_SEED=42 npx playwright test
 */
if (FAKER_SEED !== undefined) {
  fakerUK.seed(FAKER_SEED);
  fakerEN.seed(FAKER_SEED);
}

/** Random Latin letters, e.g. getRandomString(6) → 'kQzTwa' */
export function getRandomString(length: number): string {
  return fakerEN.string.alpha(length);
}

/** Unique email, e.g. 'Reina68-1735384512345@dojo.test': the timestamp keeps it unique across runs */
export function getRandomEmail(): string {
  return `${fakerEN.internet.username()}-${Date.now()}@dojo.test`;
}

/** A short random tag that makes a title unique, e.g. 'x7Kq' */
function uniqueTag(): string {
  return fakerEN.string.alphanumeric(4);
}

/*
 * Whole objects with random fields, ready to send to the API.
 * Pass only the fields a test cares about: generateCourse({ published: false }).
 */

/** A course, e.g. 'Adaptive mobile access x7Kq' in category 'games'; published by default */
export function generateCourse(overrides: Partial<CourseData> = {}): CourseData {
  return {
    title: `${fakerUK.company.catchPhrase()} ${uniqueTag()}`,
    description: fakerUK.lorem.paragraph(),
    category: fakerUK.commerce.department().toLowerCase(),
    published: true,
    ...overrides,
  };
}

/**
 * A chapter with notes; published by default.
 * The notes are one paragraph: tests look for them as one piece of text on the page.
 */
export function generateChapter(overrides: Partial<ChapterData> = {}): Required<ChapterData> {
  return {
    title: `${fakerUK.company.buzzPhrase()} ${uniqueTag()}`,
    notes: fakerUK.lorem.paragraph(),
    published: true,
    ...overrides,
  };
}

/** A small text file for a course, e.g. 'couch_hidden_happily.txt' */
export function generateFile(overrides: Partial<FileData> = {}): FileData {
  return {
    name: `${fakerEN.system.fileName({ extensionCount: 0 })}.txt`,
    mimeType: 'text/plain',
    content: fakerUK.lorem.sentence(),
    ...overrides,
  };
}

/**
 * Sign-up data for a new user, e.g. 'Микола Довгалевський'.
 * The app needs a name of 2–80 characters and a password of 8+.
 */
export function generateUser(overrides: Partial<SignUpData> = {}): SignUpData {
  return {
    email: getRandomEmail(),
    name: fakerUK.person.fullName(),
    password: fakerEN.internet.password({ length: 12 }),
    ...overrides,
  };
}
