import { expect } from '@playwright/test';
import { test } from './fixtures/fixtures';
import {
  signInViaApi,
  signInViaApiAsAdmin,
  createCourse,
} from './helpers/api-helper';
import { getRandomString } from './helpers/utils';

const course = {
  category: getRandomString(6),
  description: getRandomString(10),
  published: true,
  title: getRandomString(8),
};

test('Add new course as admin and verify it is visible to students', async ({
  adminCoursesPage,
  adminCoursePage,
  coursesPage,
  page,
}) => {
  // Admin creates a course through the API
  await signInViaApiAsAdmin(page.request);
  const courseResponse = await createCourse(
    page.request,
    course.title,
    course.description,
    course.category,
    course.published,
  );
  expect(courseResponse.status()).toBe(201);
  const courseId = (await courseResponse.json()).id;
  expect(courseId).toBeTruthy();

  // The course is in the admin list, published, and links to its own page
  await adminCoursesPage.goto();
  await expect(adminCoursesPage.courseItem(course.title)).toBeVisible();
  await expect(adminCoursesPage.courseStatus(course.title)).toHaveText(
    'Опубліковано',
  );
  await expect(adminCoursesPage.courseLink(course.title)).toHaveAttribute(
    'href',
    `/admin/courses/${courseId}`,
  );

  // The course page shows the saved data
  await adminCoursePage.goto(courseId);
  await expect(adminCoursePage.heading).toHaveText(course.title);
  await expect(adminCoursePage.titleInput).toHaveValue(course.title);
  await expect(adminCoursePage.descriptionInput).toHaveValue(
    course.description,
  );
  await expect(adminCoursePage.categoryInput).toHaveValue(course.category);
  await expect(adminCoursePage.publishedCheckbox).toBeChecked();

  // A student sees the course in the catalog
  await page.context().clearCookies();
  await signInViaApi(
    page.request,
    process.env.STUDENT_EMAIL ?? 'student@dojo.test',
    process.env.STUDENT_PASSWORD ?? 'Student-demo-2026!',
  );
  await coursesPage.goto();
  await expect(coursesPage.header.userName).toHaveText('Студент');
  await coursesPage.search(course.title);
  await expect(
    coursesPage.courseCards.filter({ hasText: course.title }),
  ).toBeVisible();
});
