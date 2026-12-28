import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Locators for one course in the admin area: /admin/courses/[courseId]
 * Each block of the page is a panel with its own heading; locators are
 * scoped to their panel, because several panels have a "Зберегти" button.
 */
export class AdminCourseLocators extends BasePage {
  readonly backToCoursesLink: Locator;
  /** The course title */
  readonly heading: Locator;

  // Налаштування курсу
  readonly settingsPanel: Locator;
  readonly titleInput: Locator;
  readonly descriptionInput: Locator;
  readonly categoryInput: Locator;
  readonly publishedCheckbox: Locator;
  readonly saveCourseButton: Locator;
  /** "Збережено" after a successful save */
  readonly settingsSuccessMessage: Locator;
  /** Error from the server after saving */
  readonly settingsErrorMessage: Locator;

  // Розділи
  readonly chaptersPanel: Locator;
  /** Opens the "Новий розділ" form */
  readonly newChapterToggle: Locator;

  // Матеріали курсу
  readonly attachmentsPanel: Locator;

  // Домашні роботи
  readonly homeworkPanel: Locator;
  readonly noHomeworkMessage: Locator;

  // Учасники: actions and locators are in StudentsPanel (see AdminCoursePage.students)
  readonly studentsPanel: Locator;

  /** Visible only when the course is published */
  readonly viewCourseLink: Locator;

  // Видалення курсу
  readonly deletePanel: Locator;
  readonly deleteCourseButton: Locator;

  constructor(page: Page) {
    super(page);

    const panel = (heading: string | RegExp) =>
      // <section> has no accessible name, so it is not a "region": find it by its heading.
      // hasNot skips the outer <section> that wraps several panels
      this.main
        .locator('section')
        .filter({ has: page.getByRole('heading', { name: heading, level: 2 }) })
        .filter({ hasNot: page.locator('section') });

    this.backToCoursesLink = this.main.getByRole('link', { name: '← Керування курсами' });
    this.heading = this.main.getByRole('heading', { level: 1 });

    this.settingsPanel = panel('Налаштування курсу');
    this.titleInput = this.settingsPanel.getByLabel('Назва курсу');
    this.descriptionInput = this.settingsPanel.getByLabel('Опис курсу (Markdown)');
    this.categoryInput = this.settingsPanel.getByLabel('Категорія');
    this.publishedCheckbox = this.settingsPanel.getByLabel('Опубліковано');
    this.saveCourseButton = this.settingsPanel.getByRole('button', { name: 'Зберегти курс' });
    this.settingsSuccessMessage = this.settingsPanel.getByRole('status');
    this.settingsErrorMessage = this.settingsPanel.getByRole('alert');

    this.chaptersPanel = panel('Розділи');
    this.newChapterToggle = this.chaptersPanel.getByText('Новий розділ', { exact: true });

    this.attachmentsPanel = panel('Матеріали курсу');

    this.homeworkPanel = panel('Домашні роботи');
    this.noHomeworkMessage = this.homeworkPanel.getByText('Робіт на перевірку поки немає.');

    this.studentsPanel = panel(/^Учасники/);

    this.viewCourseLink = this.main.getByRole('link', { name: 'Переглянути курс' });

    this.deletePanel = panel('Видалення курсу');
    this.deleteCourseButton = this.deletePanel.getByRole('button', { name: 'Видалити курс' });
  }
}
