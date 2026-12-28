import { test, expect } from '@fixtures/course-fixtures';

/**
 * Access to a course through the HTTP API (test plan item 6): enrollment rules,
 * revoking, and file downloads, checked without a browser.
 * Courses come from @fixtures/course-fixtures and are deleted after each test, even a failed one.
 */

test.describe('Access: student without enrollment', () => {
  test(
    'ACCESS-003 student cannot enroll in a draft course',
    { tag: ['@access', '@regression', '@student'] },
    async ({ student, draftCourseId }) => {
      await test.step('1. enrolling in a draft course → 404', async () => {
        expect((await student.api.courses.enroll(draftCourseId)).status()).toBe(404);
      });
    },
  );
});

test.describe('Access: self-enrollment', () => {
  test(
    'ACCESS-005 enrolling in the same course twice is harmless',
    { tag: ['@access', '@regression', '@student'] },
    async ({ accessCourse, student }) => {
      await test.step('1. enroll twice through the API', async () => {
        expect((await student.api.courses.enroll(accessCourse.id)).status()).toBe(200);
        expect((await student.api.courses.enroll(accessCourse.id)).status()).toBe(200);
      });

      await test.step('2. the lesson is open', async () => {
        expect((await student.api.chapters.getOne(accessCourse.id, accessCourse.chapterId)).status()).toBe(200);
      });
    },
  );
});

test.describe('Access: admin adds a student manually', () => {
  test(
    'ACCESS-008 student cannot add anyone to a course through the API',
    { tag: ['@access', '@regression', '@student'] },
    async ({ accessCourse, student }) => {
      await test.step('1. a student tries to add themselves → 403', async () => {
        expect((await student.api.students.add(accessCourse.id, student.email)).status()).toBe(403);
      });

      await test.step('2. the student still has no access', async () => {
        expect((await student.api.chapters.getOne(accessCourse.id, accessCourse.chapterId)).status()).toBe(403);
      });
    },
  );
});

test.describe('Access: admin revokes access', () => {
  test(
    'ACCESS-011 revoking is not a ban: the student enrolls again and keeps progress',
    { tag: ['@access', '@regression', '@admin'] },
    async ({ accessCourse, student, adminApi }) => {
      await test.step('1. the student enrolls and reads the chapter', async () => {
        expect((await student.api.courses.enroll(accessCourse.id)).status()).toBe(200);
        expect((await student.api.chapters.markRead(accessCourse.id, accessCourse.chapterId)).status()).toBe(200);
      });

      await test.step('2. admin revokes access → the lesson is closed', async () => {
        expect((await adminApi.students.revoke(accessCourse.id, student.email)).status()).toBe(200);
        expect((await student.api.chapters.getOne(accessCourse.id, accessCourse.chapterId)).status()).toBe(403);
      });

      await test.step('3. the student enrolls again and the old progress is still there', async () => {
        expect((await student.api.courses.enroll(accessCourse.id)).status()).toBe(200);
        const chapter = await student.api.chapters.getOne(accessCourse.id, accessCourse.chapterId);
        expect(chapter.status()).toBe(200);
        expect((await chapter.json()).read).toBe(true);
      });
    },
  );
});

test.describe('Access: course files', () => {
  test(
    'FILES-002 file download is a forced attachment with the original content',
    { tag: ['@files', '@regression', '@student'] },
    async ({ accessCourse, student }) => {
      await test.step('1. the student enrolls', async () => {
        expect((await student.api.courses.enroll(accessCourse.id)).status()).toBe(200);
      });

      await test.step('2. the response is an octet-stream attachment with the file', async () => {
        const response = await student.api.attachments.download(accessCourse.id, accessCourse.fileId);
        expect(response.status()).toBe(200);
        expect(response.headers()['content-type']).toBe('application/octet-stream');
        expect(response.headers()['content-disposition']).toContain('attachment;');
        expect(response.headers()['content-disposition']).toContain(accessCourse.fileName);
        expect(await response.text()).toBe(accessCourse.fileContent);
      });
    },
  );

  test(
    'FILES-003 file of another course is not found through a course the student is enrolled in',
    { tag: ['@files', '@regression', '@student'] },
    async ({ accessCourse, otherCourseId, student }) => {
      await test.step('1. the student enrolls in the other course only', async () => {
        expect((await student.api.courses.enroll(otherCourseId)).status()).toBe(200);
      });

      await test.step("2. asking for this course's file through the other course → 404", async () => {
        expect((await student.api.attachments.download(otherCourseId, accessCourse.fileId)).status()).toBe(404);
      });
    },
  );
});
