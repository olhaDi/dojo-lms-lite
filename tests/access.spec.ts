import { readFile } from 'node:fs/promises';
import { type APIRequestContext } from '@playwright/test';
import { test, expect } from './fixtures/fixtures';
import {
  createChapter,
  createCourse,
  deleteCourse,
  downloadAttachment,
  enrollViaApi,
  getChapter,
  grantAccess,
  markChapterRead,
  revokeAccess,
  signInViaApiAsAdmin,
  uploadAttachment,
} from './helpers/api-helper';
import { BASE_URL, registerStudent, useSession, type Student } from './helpers/session';
import { getRandomEmail, getRandomString } from './helpers/utils';

/**
 * Access to a course (test plan item 6):
 * self-enrollment, admin adds a student by email, admin revokes access,
 * lesson content and course files are closed without access.
 *
 * Every admin sign-in counts towards the app's limit of 20 per 15 minutes,
 * so the admin signs in once for the whole file (beforeAll), and the browser
 * reuses that session through its cookie.
 */

let admin: APIRequestContext;

/** Course created for each test: one published chapter with private notes, one file. */
type TestCourse = {
  id: string;
  title: string;
  chapterId: string;
  chapterTitle: string;
  notes: string;
  fileId: string;
  fileName: string;
  fileContent: string;
};

let course: TestCourse;
const students: Student[] = [];

test.beforeAll(async ({ playwright }) => {
  admin = await playwright.request.newContext({ baseURL: BASE_URL });
  const response = await signInViaApiAsAdmin(admin);
  expect(response.status()).toBe(200);
});

test.beforeEach(async () => {
  const title = `Доступ ${getRandomString(8)}`;
  const courseResponse = await createCourse(admin, title, 'Курс для перевірки доступу', 'access', true);
  expect(courseResponse.status()).toBe(201);
  const id = (await courseResponse.json()).id;

  const chapterTitle = `Розділ ${getRandomString(6)}`;
  const notes = `Закритий конспект ${getRandomString(12)}`;
  const chapterResponse = await createChapter(admin, id, { title: chapterTitle, notes, published: true });
  expect(chapterResponse.status()).toBe(201);
  const chapterId = (await chapterResponse.json()).id;

  const fileName = `notes-${getRandomString(6)}.txt`;
  const fileContent = `Матеріал курсу ${getRandomString(12)}`;
  const fileResponse = await uploadAttachment(admin, id, {
    name: fileName,
    mimeType: 'text/plain',
    content: fileContent,
  });
  expect(fileResponse.status()).toBe(201);
  const fileId = (await fileResponse.json()).id;

  course = { id, title, chapterId, chapterTitle, notes, fileId, fileName, fileContent };
});

test.afterEach(async () => {
  // Deleting the course also deletes its chapters, files and enrollments
  await deleteCourse(admin, course.id);
  for (const student of students.splice(0)) await student.api.dispose();
});

test.afterAll(async () => {
  await admin.dispose();
});

test.describe('Guest', () => {
  test('sees the course program, but not the lessons or files', async ({ coursePage, learnPage, page }) => {
    await coursePage.goto(course.id);
    await expect(coursePage.heading).toHaveText(course.title);
    await expect(coursePage.chapterItem(course.chapterTitle)).toBeVisible();
    await expect(coursePage.chapterLinks).toHaveCount(0);
    await expect(coursePage.signInToLearnLink).toBeVisible();
    await expect(coursePage.enrollButton).toBeHidden();
    // The public page lists chapter titles only, never the lesson text
    await expect(page.locator('main')).not.toContainText(course.notes);

    // No session → 401 from the API
    expect((await getChapter(page.request, course.id, course.chapterId)).status()).toBe(401);
    expect((await downloadAttachment(page.request, course.id, course.fileId)).status()).toBe(401);

    // The player sends a guest to sign in
    await learnPage.goto(course.id, course.chapterId);
    await expect(page).toHaveURL(/\/sign-in$/);
  });
});

test.describe('Student without access', () => {
  test('cannot open the lesson or download files', async ({ playwright, coursePage, learnPage, page }) => {
    const student = await registerStudent(playwright);
    students.push(student);
    await useSession(page, student.api);

    await coursePage.goto(course.id);
    await expect(coursePage.enrollButton).toBeVisible();
    await expect(coursePage.chapterLinks).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText(course.notes);

    // Signed in, but not enrolled → 403
    const chapter = await getChapter(student.api, course.id, course.chapterId);
    expect(chapter.status()).toBe(403);
    expect(await chapter.text()).not.toContain(course.notes);
    expect((await downloadAttachment(student.api, course.id, course.fileId)).status()).toBe(403);

    // The player sends them back to the catalog
    await learnPage.goto(course.id, course.chapterId);
    await expect(page).toHaveURL(/\/courses$/);
  });

  test('cannot enroll in a draft course', async ({ playwright }) => {
    const student = await registerStudent(playwright);
    students.push(student);
    const draft = await createCourse(admin, `Чернетка ${getRandomString(8)}`, 'draft', 'access', false);
    const draftId = (await draft.json()).id;

    try {
      expect((await enrollViaApi(student.api, draftId)).status()).toBe(404);
    } finally {
      await deleteCourse(admin, draftId);
    }
  });
});

test.describe('Self-enrollment', () => {
  test('student enrolls on the course page and opens the lesson', async ({
    playwright,
    coursePage,
    learnPage,
    dashboardPage,
    page,
  }) => {
    const student = await registerStudent(playwright);
    students.push(student);
    await useSession(page, student.api);

    await coursePage.goto(course.id);

    // Network check: the button sends POST /api/courses/:id/enroll, and the server answers ok
    const enrollResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith(`/api/courses/${course.id}/enroll`) &&
        response.request().method() === 'POST',
    );
    await coursePage.enroll();
    const response = await enrollResponse;
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ ok: true });

    // After enrolling, the page offers to start and chapter titles become links
    await expect(coursePage.startLearningLink).toBeVisible();
    await expect(coursePage.enrollButton).toBeHidden();
    await expect(coursePage.chapterLinks).toHaveCount(1);

    await coursePage.startLearningLink.click();
    await expect(page).toHaveURL(`/learn/${course.id}/${course.chapterId}`);
    await expect(learnPage.heading).toHaveText(course.chapterTitle);
    await expect(learnPage.lesson).toContainText(course.notes);

    await dashboardPage.goto();
    await expect(dashboardPage.courseCard(course.title)).toBeVisible();
  });

  test('enrolling twice is harmless', async ({ playwright }) => {
    const student = await registerStudent(playwright);
    students.push(student);

    expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);
    expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);
    expect((await getChapter(student.api, course.id, course.chapterId)).status()).toBe(200);
  });
});

test.describe('Admin adds a student manually', () => {
  test('by email in "Учасники", and the student gets access', async ({
    playwright,
    adminCoursePage,
    coursePage,
    learnPage,
    page,
  }) => {
    const student = await registerStudent(playwright);
    students.push(student);

    // Admin adds the student on the course's admin page
    await useSession(page, admin);
    await adminCoursePage.goto(course.id);
    await expect(adminCoursePage.studentsHeading).toHaveText('Учасники (0)');
    await adminCoursePage.addStudent(student.email);
    await expect(adminCoursePage.studentItem(student.email)).toBeVisible();
    await expect(adminCoursePage.studentItem(student.email)).toContainText(student.name);
    await expect(adminCoursePage.studentsHeading).toHaveText('Учасники (1)');

    // The student is enrolled without clicking "Записатися на курс"
    await useSession(page, student.api);
    await coursePage.goto(course.id);
    await expect(coursePage.startLearningLink).toBeVisible();
    await learnPage.goto(course.id, course.chapterId);
    await expect(learnPage.lesson).toContainText(course.notes);
  });

  test('an unknown email shows an error and adds nobody', async ({ adminCoursePage, page }) => {
    const unknownEmail = getRandomEmail();

    await useSession(page, admin);
    await adminCoursePage.goto(course.id);
    await adminCoursePage.addStudent(unknownEmail);

    await expect(adminCoursePage.studentsPanel.getByRole('alert')).toHaveText(
      'Користувача з таким email не знайдено',
    );
    await expect(adminCoursePage.studentItems).toHaveCount(0);
    await expect(adminCoursePage.studentsHeading).toHaveText('Учасники (0)');
  });

  test('a student cannot add anyone to a course', async ({ playwright }) => {
    const student = await registerStudent(playwright);
    students.push(student);

    expect((await grantAccess(student.api, course.id, student.email)).status()).toBe(403);
    expect((await getChapter(student.api, course.id, course.chapterId)).status()).toBe(403);
  });
});

test.describe('Admin revokes access', () => {
  test('from "Учасники": lessons and files close for the student', async ({
    playwright,
    adminCoursePage,
    coursePage,
    learnPage,
    page,
  }) => {
    const student = await registerStudent(playwright);
    students.push(student);
    expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);
    expect((await getChapter(student.api, course.id, course.chapterId)).status()).toBe(200);

    // Admin revokes access on the course's admin page (confirm() is accepted)
    await useSession(page, admin);
    await adminCoursePage.goto(course.id);
    await expect(adminCoursePage.studentItem(student.email)).toBeVisible();
    const confirmText = await adminCoursePage.removeStudent(student.email);
    // The app stores emails in lower case
    expect(confirmText).toBe(`Відкликати доступ для ${student.email.toLowerCase()}?`);
    await expect(adminCoursePage.studentItem(student.email)).toBeHidden();
    await expect(adminCoursePage.studentsHeading).toHaveText('Учасники (0)');

    // Content and files are closed again
    expect((await getChapter(student.api, course.id, course.chapterId)).status()).toBe(403);
    expect((await downloadAttachment(student.api, course.id, course.fileId)).status()).toBe(403);

    await useSession(page, student.api);
    await learnPage.goto(course.id, course.chapterId);
    await expect(page).toHaveURL(/\/courses$/);
    await coursePage.goto(course.id);
    await expect(coursePage.enrollButton).toBeVisible();
    await expect(coursePage.chapterLinks).toHaveCount(0);
  });

  test('Cancel in the confirm window keeps the student', async ({ playwright, adminCoursePage, page }) => {
    const student = await registerStudent(playwright);
    students.push(student);
    expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);

    await useSession(page, admin);
    await adminCoursePage.goto(course.id);
    await adminCoursePage.removeStudent(student.email, false);

    await expect(adminCoursePage.studentItem(student.email)).toBeVisible();
    await expect(adminCoursePage.studentsHeading).toHaveText('Учасники (1)');
    expect((await getChapter(student.api, course.id, course.chapterId)).status()).toBe(200);
  });

  test('is not a ban: the student can enroll again and keeps progress', async ({ playwright }) => {
    const student = await registerStudent(playwright);
    students.push(student);
    expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);
    expect((await markChapterRead(student.api, course.id, course.chapterId)).status()).toBe(200);

    expect((await revokeAccess(admin, course.id, student.email)).status()).toBe(200);
    expect((await getChapter(student.api, course.id, course.chapterId)).status()).toBe(403);

    expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);
    const chapter = await getChapter(student.api, course.id, course.chapterId);
    expect(chapter.status()).toBe(200);
    // Progress made before the revoke is still there
    expect((await chapter.json()).read).toBe(true);
  });
});

test.describe('Course files', () => {
  test('enrolled student downloads a file from the lesson page', async ({ playwright, learnPage, page }) => {
    const student = await registerStudent(playwright);
    students.push(student);
    expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);
    await useSession(page, student.api);

    await learnPage.goto(course.id, course.chapterId);
    await expect(learnPage.filesHeading).toBeVisible();
    await expect(learnPage.fileLink(course.fileName)).toBeVisible();

    const download = await learnPage.downloadFile(course.fileName);
    expect(download.suggestedFilename()).toBe(course.fileName);
    expect(await readFile(await download.path(), 'utf-8')).toBe(course.fileContent);
  });

  test('download is a forced attachment with the original content', async ({ playwright }) => {
    const student = await registerStudent(playwright);
    students.push(student);
    expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);

    const response = await downloadAttachment(student.api, course.id, course.fileId);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('application/octet-stream');
    expect(response.headers()['content-disposition']).toContain('attachment;');
    expect(response.headers()['content-disposition']).toContain(course.fileName);
    expect(await response.text()).toBe(course.fileContent);
  });

  test('a file of another course is not found', async ({ playwright }) => {
    const student = await registerStudent(playwright);
    students.push(student);
    expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);

    const other = await createCourse(admin, `Інший ${getRandomString(8)}`, 'other', 'access', true);
    const otherId = (await other.json()).id;
    try {
      // Enrolled in `other`, asking for this course's file through it → 404
      expect((await enrollViaApi(student.api, otherId)).status()).toBe(200);
      expect((await downloadAttachment(student.api, otherId, course.fileId)).status()).toBe(404);
    } finally {
      await deleteCourse(admin, otherId);
    }
  });
});
