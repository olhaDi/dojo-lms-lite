import { test, expect } from '@fixtures/course-fixtures';
import { USERS } from '@data/users';
import { MESSAGES } from '@data/messages';

/**
 * Courses: a course created by the admin is shown in the admin area and in the catalog.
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
