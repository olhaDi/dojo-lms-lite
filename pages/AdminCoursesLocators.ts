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

    const panel = (heading: string) =>
      // <section> has no accessible name, so it is not a "region": find it by its heading.
      // hasNot skips the outer <section> that wraps several panels
      this.main
        .locator('section')
        .filter({ has: page.getByRole('heading', { name: heading, level: 2 }) })
        .filter({ hasNot: page.locator('section') });

    this.heading = this.main.getByRole('heading', { name: 'Керування курсами', level: 1 });

    this.coursesPanel = panel('Усі курси');
    this.courseItems = this.coursesPanel.getByRole('listitem');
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
    return this.courseItem(title).getByText(/^(Опубліковано|Чернетка)$/);
  }
}
