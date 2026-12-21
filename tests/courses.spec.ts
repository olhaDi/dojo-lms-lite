import { test, expect } from '@fixtures/fixtures';
import { createCourse, deleteCourse } from '@helpers/api-helper';
import { getRandomString } from '@helpers/utils';

/** Courses: a course created by the admin is shown in the admin area and in the catalog. */

const course = {
  category: getRandomString(6),
  description: getRandomString(10),
  published: true,
  title: getRandomString(8),
};

let courseId: string;

test.afterEach(async ({ adminApi }) => {
  await deleteCourse(adminApi, courseId);
});

test.describe('Courses: admin creates a published course', () => {
  test('published course created by the admin is visible to students', async ({
    adminApi,
    studentApi,
    browserSession,
    adminCoursesPage,
    adminCoursePage,
    coursesPage,
  }) => {
    await test.step('admin creates a published course through the API', async () => {
      const response = await createCourse(adminApi, course.title, course.description, course.category, course.published);
      expect(response.status()).toBe(201);
      courseId = (await response.json()).id;
      expect(courseId).toBeTruthy();
    });

    await test.step('the admin list shows it as published, linking to its page', async () => {
      await browserSession.useSessionOf(adminApi);
      await adminCoursesPage.goto();
      await expect(adminCoursesPage.courseItem(course.title)).toBeVisible();
      await expect(adminCoursesPage.courseStatus(course.title)).toHaveText('Опубліковано');
      await expect(adminCoursesPage.courseLink(course.title)).toHaveAttribute('href', `/admin/courses/${courseId}`);
    });

    await test.step('the admin course page shows the saved data', async () => {
      await adminCoursePage.goto(courseId);
      await expect(adminCoursePage.heading).toHaveText(course.title);
      await expect(adminCoursePage.titleInput).toHaveValue(course.title);
      await expect(adminCoursePage.descriptionInput).toHaveValue(course.description);
      await expect(adminCoursePage.categoryInput).toHaveValue(course.category);
      await expect(adminCoursePage.publishedCheckbox).toBeChecked();
    });

    await test.step('a student finds the course in the catalog', async () => {
      await browserSession.useSessionOf(studentApi);
      await coursesPage.goto();
      await expect(coursesPage.header.userName).toHaveText('Студент');
      await coursesPage.search(course.title);
      await expect(coursesPage.courseCard(course.title)).toBeVisible();
    });
  });
});
