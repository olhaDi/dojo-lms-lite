import { test, expect } from '@fixtures/fixtures';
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
  uploadAttachment,
} from '@helpers/api-helper';
import { getRandomEmail, getRandomString } from '@helpers/utils';

/**
 * Access to a course (test plan item 6):
 * self-enrollment, admin adds a student by email, admin revokes access,
 * lesson content and course files are closed without access.
 *
 * The admin session comes from auth.setup.ts (fixture adminApi), a new student
 * comes from the `student` fixture, and browserSession puts their session
 * into the browser, so these tests never fill in the sign-in form.
 */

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

test.beforeEach(async ({ adminApi }) => {
  const title = `Доступ ${getRandomString(8)}`;
  const courseResponse = await createCourse(adminApi, title, 'Курс для перевірки доступу', 'access', true);
  expect(courseResponse.status()).toBe(201);
  const id = (await courseResponse.json()).id;

  const chapterTitle = `Розділ ${getRandomString(6)}`;
  const notes = `Закритий конспект ${getRandomString(12)}`;
  const chapterResponse = await createChapter(adminApi, id, { title: chapterTitle, notes, published: true });
  expect(chapterResponse.status()).toBe(201);
  const chapterId = (await chapterResponse.json()).id;

  const fileName = `notes-${getRandomString(6)}.txt`;
  const fileContent = `Матеріал курсу ${getRandomString(12)}`;
  const fileResponse = await uploadAttachment(adminApi, id, {
    name: fileName,
    mimeType: 'text/plain',
    content: fileContent,
  });
  expect(fileResponse.status()).toBe(201);
  const fileId = (await fileResponse.json()).id;

  course = { id, title, chapterId, chapterTitle, notes, fileId, fileName, fileContent };
});

test.afterEach(async ({ adminApi }) => {
  // Deleting the course also deletes its chapters, files and enrollments
  await deleteCourse(adminApi, course.id);
});

test.describe('Access: guest', () => {
  test('guest sees the course program, but not the lessons or files', async ({
    coursePage,
    learnPage,
    signInPage,
    guestApi,
  }) => {
    await test.step('the course page lists chapter titles only', async () => {
      await coursePage.goto(course.id);
      await expect(coursePage.heading).toHaveText(course.title);
      await expect(coursePage.chapterItem(course.chapterTitle)).toBeVisible();
      await expect(coursePage.chapterLinks).toHaveCount(0);
      await expect(coursePage.main).not.toContainText(course.notes);
    });

    await test.step('the side panel offers to sign in, not to enroll', async () => {
      await expect(coursePage.signInToLearnLink).toBeVisible();
      await expect(coursePage.enrollButton).toBeHidden();
    });

    await test.step('API: no session → 401 for the chapter and the file', async () => {
      expect((await getChapter(guestApi, course.id, course.chapterId)).status()).toBe(401);
      expect((await downloadAttachment(guestApi, course.id, course.fileId)).status()).toBe(401);
    });

    await test.step('the player sends a guest to the sign-in form', async () => {
      await learnPage.goto(course.id, course.chapterId);
      await expect(signInPage.heading).toBeVisible();
    });
  });
});

test.describe('Access: student without enrollment', () => {
  test('student without enrollment cannot open the lesson or download files', async ({
    student,
    browserSession,
    coursePage,
    coursesPage,
    learnPage,
  }) => {
    await test.step('sign the browser in as a new student', async () => {
      await browserSession.useSessionOf(student.api);
    });

    await test.step('the course page offers to enroll, chapters are not links', async () => {
      await coursePage.goto(course.id);
      await expect(coursePage.enrollButton).toBeVisible();
      await expect(coursePage.chapterLinks).toHaveCount(0);
      await expect(coursePage.main).not.toContainText(course.notes);
    });

    await test.step('API: signed in but not enrolled → 403', async () => {
      const chapter = await getChapter(student.api, course.id, course.chapterId);
      expect(chapter.status()).toBe(403);
      expect(await chapter.text()).not.toContain(course.notes);
      expect((await downloadAttachment(student.api, course.id, course.fileId)).status()).toBe(403);
    });

    await test.step('the player sends the student back to the catalog', async () => {
      await learnPage.goto(course.id, course.chapterId);
      await expect(coursesPage.heading).toBeVisible();
    });
  });

  test('student cannot enroll in a draft course', async ({ student, adminApi }) => {
    const draftId = await test.step('admin creates a draft course', async () => {
      const draft = await createCourse(adminApi, `Чернетка ${getRandomString(8)}`, 'draft', 'access', false);
      return (await draft.json()).id as string;
    });

    await test.step('enrolling in the draft → 404', async () => {
      expect((await enrollViaApi(student.api, draftId)).status()).toBe(404);
    });

    await test.step('clean up the draft', async () => {
      await deleteCourse(adminApi, draftId);
    });
  });
});

test.describe('Access: self-enrollment', () => {
  test('student enrolls on the course page and opens the lesson', async ({
    student,
    browserSession,
    coursePage,
    learnPage,
    dashboardPage,
  }) => {
    await test.step('open the course page as a new student', async () => {
      await browserSession.useSessionOf(student.api);
      await coursePage.goto(course.id);
    });

    await test.step('click "Записатися на курс": the browser sends POST /enroll, the server answers ok', async () => {
      const exchange = await coursePage.enrollAndCaptureResponse();
      expect(exchange.method).toBe('POST');
      expect(exchange.status).toBe(200);
      expect(exchange.body).toEqual({ ok: true });
    });

    await test.step('the page offers to start, chapter titles become links', async () => {
      await expect(coursePage.startLearningLink).toBeVisible();
      await expect(coursePage.enrollButton).toBeHidden();
      await expect(coursePage.chapterLinks).toHaveCount(1);
    });

    await test.step('"Перейти до навчання" opens the lesson with its notes', async () => {
      await coursePage.startLearningLink.click();
      await expect(learnPage.heading).toHaveText(course.chapterTitle);
      await expect(learnPage.lesson).toContainText(course.notes);
    });

    await test.step('the course is on the dashboard', async () => {
      await dashboardPage.goto();
      await expect(dashboardPage.courseCard(course.title)).toBeVisible();
    });
  });

  test('enrolling in the same course twice is harmless', async ({ student }) => {
    await test.step('enroll twice through the API', async () => {
      expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);
      expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);
    });

    await test.step('the lesson is open', async () => {
      expect((await getChapter(student.api, course.id, course.chapterId)).status()).toBe(200);
    });
  });
});

test.describe('Access: admin adds a student manually', () => {
  test('admin adds a student by email and the student gets access', async ({
    student,
    browserSession,
    adminApi,
    adminCoursePage,
    coursePage,
    learnPage,
  }) => {
    await test.step('admin opens the course: no students yet', async () => {
      await browserSession.useSessionOf(adminApi);
      await adminCoursePage.goto(course.id);
      await expect(adminCoursePage.students.heading).toHaveText('Учасники (0)');
    });

    await test.step('admin adds the student by email', async () => {
      await adminCoursePage.students.add(student.email);
      await expect(adminCoursePage.students.item(student.email)).toBeVisible();
      await expect(adminCoursePage.students.item(student.email)).toContainText(student.name);
      await expect(adminCoursePage.students.heading).toHaveText('Учасники (1)');
    });

    await test.step('the student is enrolled without clicking "Записатися на курс"', async () => {
      await browserSession.useSessionOf(student.api);
      await coursePage.goto(course.id);
      await expect(coursePage.startLearningLink).toBeVisible();
    });

    await test.step('the student can read the lesson', async () => {
      await learnPage.goto(course.id, course.chapterId);
      await expect(learnPage.lesson).toContainText(course.notes);
    });
  });

  test('admin adding an unknown email sees an error and nobody is added', async ({
    browserSession,
    adminApi,
    adminCoursePage,
  }) => {
    await test.step('admin adds an email nobody registered with', async () => {
      await browserSession.useSessionOf(adminApi);
      await adminCoursePage.goto(course.id);
      await adminCoursePage.students.add(getRandomEmail());
    });

    await test.step('an error is shown and the list stays empty', async () => {
      await expect(adminCoursePage.students.errorMessage).toHaveText('Користувача з таким email не знайдено');
      await expect(adminCoursePage.students.items).toHaveCount(0);
      await expect(adminCoursePage.students.heading).toHaveText('Учасники (0)');
    });
  });

  test('student cannot add anyone to a course through the API', async ({ student }) => {
    await test.step('a student tries to add themselves → 403', async () => {
      expect((await grantAccess(student.api, course.id, student.email)).status()).toBe(403);
    });

    await test.step('the student still has no access', async () => {
      expect((await getChapter(student.api, course.id, course.chapterId)).status()).toBe(403);
    });
  });
});

test.describe('Access: admin revokes access', () => {
  test('admin revokes access and lessons and files close for the student', async ({
    student,
    browserSession,
    adminApi,
    adminCoursePage,
    coursePage,
    coursesPage,
    learnPage,
  }) => {
    await test.step('the student is enrolled and can read the lesson', async () => {
      expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);
      expect((await getChapter(student.api, course.id, course.chapterId)).status()).toBe(200);
    });

    await test.step('admin clicks "Відкликати доступ" and confirms', async () => {
      await browserSession.useSessionOf(adminApi);
      await adminCoursePage.goto(course.id);
      await expect(adminCoursePage.students.item(student.email)).toBeVisible();
      const confirmText = await adminCoursePage.students.remove(student.email);
      // The app stores emails in lower case
      expect(confirmText).toBe(`Відкликати доступ для ${student.email.toLowerCase()}?`);
    });

    await test.step('the student is gone from "Учасники"', async () => {
      await expect(adminCoursePage.students.item(student.email)).toBeHidden();
      await expect(adminCoursePage.students.heading).toHaveText('Учасники (0)');
    });

    await test.step('API: the lesson and the file are closed again (403)', async () => {
      expect((await getChapter(student.api, course.id, course.chapterId)).status()).toBe(403);
      expect((await downloadAttachment(student.api, course.id, course.fileId)).status()).toBe(403);
    });

    await test.step('UI: the player sends the student to the catalog, the course offers to enroll', async () => {
      await browserSession.useSessionOf(student.api);
      await learnPage.goto(course.id, course.chapterId);
      await expect(coursesPage.heading).toBeVisible();
      await coursePage.goto(course.id);
      await expect(coursePage.enrollButton).toBeVisible();
      await expect(coursePage.chapterLinks).toHaveCount(0);
    });
  });

  test('admin cancels the confirm window and the student keeps access', async ({
    student,
    browserSession,
    adminApi,
    adminCoursePage,
  }) => {
    await test.step('the student is enrolled', async () => {
      expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);
    });

    await test.step('admin clicks "Відкликати доступ" and cancels', async () => {
      await browserSession.useSessionOf(adminApi);
      await adminCoursePage.goto(course.id);
      await adminCoursePage.students.remove(student.email, false);
    });

    await test.step('the student is still enrolled', async () => {
      await expect(adminCoursePage.students.item(student.email)).toBeVisible();
      await expect(adminCoursePage.students.heading).toHaveText('Учасники (1)');
      expect((await getChapter(student.api, course.id, course.chapterId)).status()).toBe(200);
    });
  });

  test('revoking is not a ban: the student enrolls again and keeps progress', async ({
    student,
    adminApi,
  }) => {
    await test.step('the student enrolls and reads the chapter', async () => {
      expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);
      expect((await markChapterRead(student.api, course.id, course.chapterId)).status()).toBe(200);
    });

    await test.step('admin revokes access → the lesson is closed', async () => {
      expect((await revokeAccess(adminApi, course.id, student.email)).status()).toBe(200);
      expect((await getChapter(student.api, course.id, course.chapterId)).status()).toBe(403);
    });

    await test.step('the student enrolls again and the old progress is still there', async () => {
      expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);
      const chapter = await getChapter(student.api, course.id, course.chapterId);
      expect(chapter.status()).toBe(200);
      expect((await chapter.json()).read).toBe(true);
    });
  });
});

test.describe('Access: course files', () => {
  test('enrolled student downloads a course file from the lesson page', async ({
    student,
    browserSession,
    learnPage,
  }) => {
    await test.step('the enrolled student opens the lesson', async () => {
      expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);
      await browserSession.useSessionOf(student.api);
      await learnPage.goto(course.id, course.chapterId);
    });

    await test.step('"Файли курсу" lists the file', async () => {
      await expect(learnPage.filesHeading).toBeVisible();
      await expect(learnPage.fileLink(course.fileName)).toBeVisible();
    });

    await test.step('the downloaded file has the original name and content', async () => {
      const file = await learnPage.downloadFile(course.fileName);
      expect(file.fileName).toBe(course.fileName);
      expect(file.content).toBe(course.fileContent);
    });
  });

  test('file download is a forced attachment with the original content', async ({ student }) => {
    await test.step('the student enrolls', async () => {
      expect((await enrollViaApi(student.api, course.id)).status()).toBe(200);
    });

    await test.step('the response is an octet-stream attachment with the file', async () => {
      const response = await downloadAttachment(student.api, course.id, course.fileId);
      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toBe('application/octet-stream');
      expect(response.headers()['content-disposition']).toContain('attachment;');
      expect(response.headers()['content-disposition']).toContain(course.fileName);
      expect(await response.text()).toBe(course.fileContent);
    });
  });

  test('file of another course is not found through a course the student is enrolled in', async ({
    student,
    adminApi,
  }) => {
    const otherId = await test.step('admin creates another course, the student enrolls there', async () => {
      const other = await createCourse(adminApi, `Інший ${getRandomString(8)}`, 'other', 'access', true);
      const id = (await other.json()).id as string;
      expect((await enrollViaApi(student.api, id)).status()).toBe(200);
      return id;
    });

    await test.step('asking for this course\'s file through the other course → 404', async () => {
      expect((await downloadAttachment(student.api, otherId, course.fileId)).status()).toBe(404);
    });

    await test.step('clean up the other course', async () => {
      await deleteCourse(adminApi, otherId);
    });
  });
});
