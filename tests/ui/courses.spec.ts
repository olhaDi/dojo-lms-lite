import { test, expect } from '@fixtures/course-fixtures';
import { USERS } from '@data/users';
import { MESSAGES } from '@data/messages';
import { generateCourse } from '@data/data-generator';

/**
 * Courses: the admin creates, edits and deletes courses, and students see the published ones.
 * publishedCourse comes from @fixtures/course-fixtures: the admin creates it through the API.
 */

test.describe('Courses: admin creates a published course', () => {
  test(
    'COURSE-001 Published course created by the admin is visible to students',
    { tag: ['@courses', '@smoke', '@admin', '@student'] },
    async ({
      adminApi,
      studentApi,
      publishedCourse,
      browserSession,
      adminCoursesPage,
      adminCoursePage,
      coursesPage,
    }) => {
      await test.step('1. admin creates a published course through the API', async () => {
        expect(publishedCourse.id).toBeTruthy();
        expect(publishedCourse.published).toBe(true);
      });

      await test.step('2. the admin list shows it as published, linking to its page', async () => {
        await browserSession.useSessionOf(adminApi);
        await adminCoursesPage.goto();
        await expect(adminCoursesPage.courseItem(publishedCourse.title)).toBeVisible();
        await expect(adminCoursesPage.courseStatus(publishedCourse.title)).toHaveText(MESSAGES.courseStatus.published);
        await expect(adminCoursesPage.courseLink(publishedCourse.title)).toHaveAttribute(
          'href',
          `/admin/courses/${publishedCourse.id}`,
        );
      });

      await test.step('3. the admin course page shows the saved data', async () => {
        await adminCoursePage.goto(publishedCourse.id);
        await expect(adminCoursePage.heading).toHaveText(publishedCourse.title);
        await expect(adminCoursePage.titleInput).toHaveValue(publishedCourse.title);
        await expect(adminCoursePage.descriptionInput).toHaveValue(publishedCourse.description);
        await expect(adminCoursePage.categoryInput).toHaveValue(publishedCourse.category);
        await expect(adminCoursePage.publishedCheckbox).toBeChecked();
      });

      await test.step('4. a student finds the course in the catalog', async () => {
        await browserSession.useSessionOf(studentApi);
        await coursesPage.goto();
        await expect(coursesPage.header.userName).toHaveText(USERS.student.name);
        await coursesPage.search(publishedCourse.title);
        await expect(coursesPage.courseCard(publishedCourse.title)).toBeVisible();
      });
    },
  );
});

test.describe('Courses: admin manages courses in the admin area', () => {
  test.use({ signedInAs: 'admin' });

  test(
    'COURSE-002 admin creates a draft through the form and students do not see it',
    { tag: ['@courses', '@smoke', '@admin'] },
    async ({ removeCourseAfterTest, adminCoursesPage, adminCoursePage, browserSession, studentApi, coursesPage }) => {
      const course = generateCourse({ published: false });

      await test.step('1. fill in "Новий курс": the app opens the new course', async () => {
        await adminCoursesPage.goto();
        removeCourseAfterTest(await adminCoursesPage.createCourse(course));
        await expect(adminCoursePage.heading).toHaveText(course.title);
      });

      await test.step('2. the course settings show what was entered', async () => {
        await expect(adminCoursePage.titleInput).toHaveValue(course.title);
        await expect(adminCoursePage.descriptionInput).toHaveValue(course.description);
        await expect(adminCoursePage.categoryInput).toHaveValue(course.category);
        await expect(adminCoursePage.publishedCheckbox).not.toBeChecked();
      });

      await test.step('3. the course list shows it as a draft and opens it', async () => {
        await adminCoursesPage.goto();
        await expect(adminCoursesPage.courseStatus(course.title)).toHaveText(MESSAGES.courseStatus.draft);
        await adminCoursesPage.openCourse(course.title);
        await expect(adminCoursePage.heading).toHaveText(course.title);
      });

      await test.step('4. a student does not find the draft in the catalog', async () => {
        await browserSession.useSessionOf(studentApi);
        await coursesPage.goto();
        await coursesPage.search(course.title);
        await expect(coursesPage.emptyMessage).toBeVisible();
      });
    },
  );

  test(
    'COURSE-003 admin edits a course and the changes are saved',
    { tag: ['@courses', '@regression', '@admin'] },
    async ({ publishedCourse, adminCoursePage, adminCoursesPage }) => {
      const changes = generateCourse({ published: false });

      await test.step('1. change every field and save', async () => {
        await adminCoursePage.goto(publishedCourse.id);
        await adminCoursePage.editCourse(changes);
        await expect(adminCoursePage.settingsSuccessMessage).toHaveText(MESSAGES.saved);
      });

      await test.step('2. after a reload the page shows the new data', async () => {
        await adminCoursePage.reload();
        await expect(adminCoursePage.heading).toHaveText(changes.title);
        await expect(adminCoursePage.titleInput).toHaveValue(changes.title);
        await expect(adminCoursePage.descriptionInput).toHaveValue(changes.description);
        await expect(adminCoursePage.categoryInput).toHaveValue(changes.category);
        await expect(adminCoursePage.publishedCheckbox).not.toBeChecked();
      });

      await test.step('3. the course list shows the new title as a draft', async () => {
        await adminCoursesPage.goto();
        await expect(adminCoursesPage.courseStatus(changes.title)).toHaveText(MESSAGES.courseStatus.draft);
        await expect(adminCoursesPage.courseItem(publishedCourse.title)).toBeHidden();
      });
    },
  );

  test(
    'COURSE-004 admin deletes a course after confirming',
    { tag: ['@courses', '@smoke', '@admin'] },
    async ({ publishedCourse, adminCoursePage, adminCoursesPage }) => {
      await test.step('1. click "Видалити курс": the confirm window asks first', async () => {
        await adminCoursePage.goto(publishedCourse.id);
        expect(await adminCoursePage.deleteCourse()).toBe(MESSAGES.deleteCourseConfirm);
      });

      await test.step('2. the app opens the course list without the course', async () => {
        await expect(adminCoursesPage.heading).toBeVisible();
        await expect(adminCoursesPage.courseItem(publishedCourse.title)).toBeHidden();
      });
    },
  );

  test(
    'COURSE-005 admin cancels deleting and the course stays',
    { tag: ['@courses', '@regression', '@admin'] },
    async ({ publishedCourse, adminCoursePage, adminCoursesPage }) => {
      await test.step('1. click "Видалити курс" and cancel the confirm window', async () => {
        await adminCoursePage.goto(publishedCourse.id);
        await adminCoursePage.deleteCourse(false);
      });

      await test.step('2. the course page stays open and the course is still in the list', async () => {
        await expect(adminCoursePage.heading).toHaveText(publishedCourse.title);
        await adminCoursesPage.goto();
        await expect(adminCoursesPage.courseItem(publishedCourse.title)).toBeVisible();
      });
    },
  );
});
