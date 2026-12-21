import { test as base, expect } from '@playwright/test';
import { CoursesPage } from '../../pages/CoursesPage';
import { SignInPage } from '../../pages/SignInPage';
import { DashboardPage } from '../../pages/DashboardPage';
import { AdminCoursePage } from '../../pages/AdminCoursePage';
import { AdminCoursesPage } from '../../pages/AdminCoursesPage';
import { CoursePage } from '../../pages/CoursePage';
import { LearnPage } from '../../pages/LearnPage';

type MyFixture = {
  coursesPage: CoursesPage;
  signInPage: SignInPage;
  dashboardPage: DashboardPage;
  adminCoursePage: AdminCoursePage;
  adminCoursesPage: AdminCoursesPage;
  coursePage: CoursePage;
  learnPage: LearnPage;
};

const test = base.extend<MyFixture>({
  coursesPage: async ({ page }, use) => {
    const coursesPage = new CoursesPage(page);
    await use(coursesPage);
  },
  signInPage: async ({ page }, use) => {
    const signInPage = new SignInPage(page);
    await use(signInPage);
  },
  dashboardPage: async ({ page }, use) => {
    const dashboardPage = new DashboardPage(page);
    await use(dashboardPage);
  },
  adminCoursePage: async ({ page }, use) => {
    const adminCoursePage = new AdminCoursePage(page);
    await use(adminCoursePage);
  },
  adminCoursesPage: async ({ page }, use) => {
    const adminCoursesPage = new AdminCoursesPage(page);
    await use(adminCoursesPage);
  },
  coursePage: async ({ page }, use) => {
    const coursePage = new CoursePage(page);
    await use(coursePage);
  },
  learnPage: async ({ page }, use) => {
    const learnPage = new LearnPage(page);
    await use(learnPage);
  },
});

export { test, expect };
