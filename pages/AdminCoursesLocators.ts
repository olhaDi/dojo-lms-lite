import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** Locators for the admin course list: /admin/courses */
export class AdminCoursesLocators extends BasePage {
  readonly heading: Locator;

  // Усі курси
  readonly coursesPanel: Locator;
  /** One <li> per course: a link to the course and a status badge */
  readonly courseItems: Locator;
  /** "Створіть перший курс." when there are no courses */
  readonly emptyMessage: Locator;

  // Новий курс
  readonly newCoursePanel: Locator;
  readonly titleInput: Locator;
  readonly descriptionInput: Locator;
  readonly categoryInput: Locator;
  readonly publishedCheckbox: Locator;
  readonly createCourseButton: Locator;
  /** Error from the server after "Створити курс" */
  readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);

    const main = page.locator('main');
    const panel = (heading: string) =>
      main.locator('section.panel').filter({
        has: page.getByRole('heading', { name: heading, level: 2 }),
      });

    this.heading = main.getByRole('heading', { name: 'Керування курсами', level: 1 });

    this.coursesPanel = panel('Усі курси');
    this.courseItems = this.coursesPanel.locator('ul.list > li');
    this.emptyMessage = this.coursesPanel.getByText('Створіть перший курс.');

    this.newCoursePanel = panel('Новий курс');
    this.titleInput = this.newCoursePanel.getByLabel('Назва курсу');
    this.descriptionInput = this.newCoursePanel.getByLabel('Опис курсу (Markdown)');
    this.categoryInput = this.newCoursePanel.getByLabel('Категорія');
    this.publishedCheckbox = this.newCoursePanel.getByLabel('Опубліковано');
    this.createCourseButton = this.newCoursePanel.getByRole('button', { name: 'Створити курс' });
    this.errorMessage = this.newCoursePanel.getByRole('alert');
  }

  /** One course in the list, found by its exact title. */
  courseItem(title: string): Locator {
    return this.courseItems.filter({
      has: this.page.getByRole('link', { name: title, exact: true }),
    });
  }

  /** Link that opens the course's admin page. */
  courseLink(title: string): Locator {
    return this.courseItem(title).getByRole('link');
  }

  /** Status badge of a course: "Опубліковано" or "Чернетка". */
  courseStatus(title: string): Locator {
    return this.courseItem(title).locator('.badge');
  }
}
