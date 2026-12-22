import { test, expect } from '@fixtures/course-fixtures';
import { enrollViaApi, getChapter, downloadAttachment } from '@helpers/api-helper';
import { getRandomEmail } from '@helpers/utils';

/**
 * Access to a course through the UI (test plan item 6): what guests, students and the
 * admin see and can do in the browser. API-only access checks are in tests/api/access.spec.ts.
 *
 * accessCourse (a course with a chapter and a file) comes from @fixtures/course-fixtures,
 * a new student from the `student` fixture; browserSession puts a session into the browser,
 * so these tests never fill in the sign-in form.
 */

test.describe('Access: guest', () => {
  test(
    'ACCESS-001 guest sees the course program, but not the lessons or files',
    { tag: ['@access', '@regression'] },
    async ({ accessCourse, coursePage, learnPage, signInPage, guestApi }) => {
      await test.step('1. the course page lists chapter titles only', async () => {
        await coursePage.goto(accessCourse.id);
        await expect(coursePage.heading).toHaveText(accessCourse.title);
        await expect(coursePage.chapterItem(accessCourse.chapterTitle)).toBeVisible();
        await expect(coursePage.chapterLinks).toHaveCount(0);
        await expect(coursePage.main).not.toContainText(accessCourse.notes);
      });

      await test.step('2. the side panel offers to sign in, not to enroll', async () => {
        await expect(coursePage.signInToLearnLink).toBeVisible();
        await expect(coursePage.enrollButton).toBeHidden();
      });

      await test.step('3. API: no session → 401 for the chapter and the file', async () => {
        expect((await getChapter(guestApi, accessCourse.id, accessCourse.chapterId)).status()).toBe(401);
        expect((await downloadAttachment(guestApi, accessCourse.id, accessCourse.fileId)).status()).toBe(401);
      });

      await test.step('4. the player sends a guest to the sign-in form', async () => {
        await learnPage.goto(accessCourse.id, accessCourse.chapterId);
        await expect(signInPage.heading).toBeVisible();
      });
    },
  );
});

test.describe('Access: student without enrollment', () => {
  test(
    'ACCESS-002 student without enrollment cannot open the lesson or download files',
    { tag: ['@access', '@regression', '@student'] },
    async ({ accessCourse, student, browserSession, coursePage, coursesPage, learnPage }) => {
      await test.step('1. sign the browser in as a new student', async () => {
        await browserSession.useSessionOf(student.api);
      });

      await test.step('2. the course page offers to enroll, chapters are not links', async () => {
        await coursePage.goto(accessCourse.id);
        await expect(coursePage.enrollButton).toBeVisible();
        await expect(coursePage.chapterLinks).toHaveCount(0);
        await expect(coursePage.main).not.toContainText(accessCourse.notes);
      });

      await test.step('3. API: signed in but not enrolled → 403', async () => {
        const chapter = await getChapter(student.api, accessCourse.id, accessCourse.chapterId);
        expect(chapter.status()).toBe(403);
        expect(await chapter.text()).not.toContain(accessCourse.notes);
        expect((await downloadAttachment(student.api, accessCourse.id, accessCourse.fileId)).status()).toBe(403);
      });

      await test.step('4. the player sends the student back to the catalog', async () => {
        await learnPage.goto(accessCourse.id, accessCourse.chapterId);
        await expect(coursesPage.heading).toBeVisible();
      });
    },
  );
});

test.describe('Access: self-enrollment', () => {
  test(
    'ACCESS-004 student enrolls on the course page and opens the lesson',
    { tag: ['@access', '@smoke', '@student'] },
    async ({ accessCourse, student, browserSession, coursePage, learnPage, dashboardPage }) => {
      await test.step('1. open the course page as a new student', async () => {
        await browserSession.useSessionOf(student.api);
        await coursePage.goto(accessCourse.id);
      });

      await test.step('2. click "Записатися на курс": the browser sends POST /enroll, the server answers ok', async () => {
        const exchange = await coursePage.enrollAndCaptureResponse();
        expect(exchange.method).toBe('POST');
        expect(exchange.status).toBe(200);
        expect(exchange.body).toEqual({ ok: true });
      });

      await test.step('3. the page offers to start, chapter titles become links', async () => {
        await expect(coursePage.startLearningLink).toBeVisible();
        await expect(coursePage.enrollButton).toBeHidden();
        await expect(coursePage.chapterLinks).toHaveCount(1);
      });

      await test.step('4. "Перейти до навчання" opens the lesson with its notes', async () => {
        await coursePage.startLearning();
        await expect(learnPage.heading).toHaveText(accessCourse.chapterTitle);
        await expect(learnPage.lesson).toContainText(accessCourse.notes);
      });

      await test.step('5. the course is on the dashboard', async () => {
        await dashboardPage.goto();
        await expect(dashboardPage.courseCard(accessCourse.title)).toBeVisible();
      });
    },
  );
});

test.describe('Access: admin adds a student manually', () => {
  test(
    'ACCESS-006 admin adds a student by email and the student gets access',
    { tag: ['@access', '@smoke', '@admin'] },
    async ({ accessCourse, student, browserSession, adminApi, adminCoursePage, coursePage, learnPage }) => {
      await test.step('1. admin opens the course: no students yet', async () => {
        await browserSession.useSessionOf(adminApi);
        await adminCoursePage.goto(accessCourse.id);
        await expect(adminCoursePage.students.heading).toHaveText('Учасники (0)');
      });

      await test.step('2. admin adds the student by email', async () => {
        await adminCoursePage.students.add(student.email);
        await expect(adminCoursePage.students.item(student.email)).toBeVisible();
        await expect(adminCoursePage.students.item(student.email)).toContainText(student.name);
        await expect(adminCoursePage.students.heading).toHaveText('Учасники (1)');
      });

      await test.step('3. the student is enrolled without clicking "Записатися на курс"', async () => {
        await browserSession.useSessionOf(student.api);
        await coursePage.goto(accessCourse.id);
        await expect(coursePage.startLearningLink).toBeVisible();
      });

      await test.step('4. the student can read the lesson', async () => {
        await learnPage.goto(accessCourse.id, accessCourse.chapterId);
        await expect(learnPage.lesson).toContainText(accessCourse.notes);
      });
    },
  );

  test(
    'ACCESS-007 admin adding an unknown email sees an error and nobody is added',
    { tag: ['@access', '@regression', '@admin'] },
    async ({ accessCourse, browserSession, adminApi, adminCoursePage }) => {
      await test.step('1. admin adds an email nobody registered with', async () => {
        await browserSession.useSessionOf(adminApi);
        await adminCoursePage.goto(accessCourse.id);
        await adminCoursePage.students.add(getRandomEmail());
      });

      await test.step('2. an error is shown and the list stays empty', async () => {
        await expect(adminCoursePage.students.errorMessage).toHaveText('Користувача з таким email не знайдено');
        await expect(adminCoursePage.students.items).toHaveCount(0);
        await expect(adminCoursePage.students.heading).toHaveText('Учасники (0)');
      });
    },
  );
});

test.describe('Access: admin revokes access', () => {
  test(
    'ACCESS-009 admin revokes access and lessons and files close for the student',
    { tag: ['@access', '@smoke', '@admin'] },
    async ({
      accessCourse,
      student,
      browserSession,
      adminApi,
      adminCoursePage,
      coursePage,
      coursesPage,
      learnPage,
    }) => {
      await test.step('1. the student is enrolled and can read the lesson', async () => {
        expect((await enrollViaApi(student.api, accessCourse.id)).status()).toBe(200);
        expect((await getChapter(student.api, accessCourse.id, accessCourse.chapterId)).status()).toBe(200);
      });

      await test.step('2. admin clicks "Відкликати доступ" and confirms', async () => {
        await browserSession.useSessionOf(adminApi);
        await adminCoursePage.goto(accessCourse.id);
        await expect(adminCoursePage.students.item(student.email)).toBeVisible();
        const confirmText = await adminCoursePage.students.remove(student.email);
        // The app stores emails in lower case
        expect(confirmText).toBe(`Відкликати доступ для ${student.email.toLowerCase()}?`);
      });

      await test.step('3. the student is gone from "Учасники"', async () => {
        await expect(adminCoursePage.students.item(student.email)).toBeHidden();
        await expect(adminCoursePage.students.heading).toHaveText('Учасники (0)');
      });

      await test.step('4. API: the lesson and the file are closed again (403)', async () => {
        expect((await getChapter(student.api, accessCourse.id, accessCourse.chapterId)).status()).toBe(403);
        expect((await downloadAttachment(student.api, accessCourse.id, accessCourse.fileId)).status()).toBe(403);
      });

      await test.step('5. UI: the player sends the student to the catalog, the course offers to enroll', async () => {
        await browserSession.useSessionOf(student.api);
        await learnPage.goto(accessCourse.id, accessCourse.chapterId);
        await expect(coursesPage.heading).toBeVisible();
        await coursePage.goto(accessCourse.id);
        await expect(coursePage.enrollButton).toBeVisible();
        await expect(coursePage.chapterLinks).toHaveCount(0);
      });
    },
  );

  test(
    'ACCESS-010 admin cancels the confirm window and the student keeps access',
    { tag: ['@access', '@regression', '@admin'] },
    async ({ accessCourse, student, browserSession, adminApi, adminCoursePage }) => {
      await test.step('1. the student is enrolled', async () => {
        expect((await enrollViaApi(student.api, accessCourse.id)).status()).toBe(200);
      });

      await test.step('2. admin clicks "Відкликати доступ" and cancels', async () => {
        await browserSession.useSessionOf(adminApi);
        await adminCoursePage.goto(accessCourse.id);
        await adminCoursePage.students.remove(student.email, false);
      });

      await test.step('3. the student is still enrolled', async () => {
        await expect(adminCoursePage.students.item(student.email)).toBeVisible();
        await expect(adminCoursePage.students.heading).toHaveText('Учасники (1)');
        expect((await getChapter(student.api, accessCourse.id, accessCourse.chapterId)).status()).toBe(200);
      });
    },
  );
});

test.describe('Access: course files', () => {
  test(
    'FILES-001 enrolled student downloads a course file from the lesson page',
    { tag: ['@files', '@smoke', '@student'] },
    async ({ accessCourse, student, browserSession, learnPage }) => {
      await test.step('1. the enrolled student opens the lesson', async () => {
        expect((await enrollViaApi(student.api, accessCourse.id)).status()).toBe(200);
        await browserSession.useSessionOf(student.api);
        await learnPage.goto(accessCourse.id, accessCourse.chapterId);
      });

      await test.step('2. "Файли курсу" lists the file', async () => {
        await expect(learnPage.filesHeading).toBeVisible();
        await expect(learnPage.fileLink(accessCourse.fileName)).toBeVisible();
      });

      await test.step('3. the downloaded file has the original name and content', async () => {
        const file = await learnPage.downloadFile(accessCourse.fileName);
        expect(file.fileName).toBe(accessCourse.fileName);
        expect(file.content).toBe(accessCourse.fileContent);
      });
    },
  );
});
