import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** Locators for the student's learning space: /dashboard */
export class DashboardLocators extends BasePage {
  readonly heading: Locator;
  readonly welcomeText: Locator;
  readonly courseCards: Locator;
  readonly emptyMessage: Locator;
  readonly chooseCourseLink: Locator;

  constructor(page: Page) {
    super(page);

    this.heading = this.main.getByRole('heading', { name: 'Моє навчання', level: 1 });
    this.welcomeText = this.main.getByText(/^Вітаємо,/);
    this.courseCards = this.main.getByRole('article');
    this.emptyMessage = this.main.getByText('Ви ще не записані на курси.');
    this.chooseCourseLink = this.main.getByRole('link', { name: 'Обрати курс →' });
  }

  /** Card of one enrolled course, found by its title. */
  courseCard(title: string): Locator {
    return this.courseCards.filter({ has: this.page.getByRole('heading', { name: title }) });
  }
}
