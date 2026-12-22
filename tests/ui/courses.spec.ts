import { test as base, expect } from '@fixtures/fixtures';
import { USERS } from '@data/users';
import { createCourse, deleteCourse } from '@helpers/api-helper';
import { getRandomString } from '@helpers/utils';

/** Courses: a course created by the admin is shown in the admin area and in the catalog. */

type PublishedCourse = {
  title: string;
  description: string;
  category: string;
  published: boolean;
  /** HTTP status of the create request: the test checks it is 201 */
  status: number;
  id: string;
};

const test = base.extend<{ publishedCourse: PublishedCourse }>({
  /** A published course with random data, created by the admin through the API and deleted after the test */
  publishedCourse: async ({ adminApi }, use) => {
    const data = {
      title: getRandomString(8),
      description: getRandomString(10),
      category: getRandomString(6),
      published: true,
    };
    const response = await createCourse(adminApi, data.title, data.description, data.category, data.published);
    const { id } = (await response.json()) as { id: string };
    await use({ ...data, status: response.status(), id });
    if (id) {
      await deleteCourse(adminApi, id);
    }
  },
});

test.describe('Courses: admin creates a published course', () => {
  test(
    'COURSE-001 Published course created by the admin is visible to students',
    { tag: ['@courses', '@smoke', '@admin', '@student'] },
    async ({ adminApi, studentApi, publishedCourse, browserSession, adminCoursesPage, adminCoursePage, coursesPage }) => {
      await test.step('1. admin creates a published course through the API', async () => {
        expect(publishedCourse.status).toBe(201);
        expect(publishedCourse.id).toBeTruthy();
      });

      await test.step('2. the admin list shows it as published, linking to its page', async () => {
        await browserSession.useSessionOf(adminApi);
        await adminCoursesPage.goto();
        await expect(adminCoursesPage.courseItem(publishedCourse.title)).toBeVisible();
        await expect(adminCoursesPage.courseStatus(publishedCourse.title)).toHaveText('Опубліковано');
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
