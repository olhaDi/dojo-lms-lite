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

    const main = page.locator('main');
    this.heading = main.getByRole('heading', { name: 'Моє навчання', level: 1 });
    this.welcomeText = main.getByText(/^Вітаємо,/);
    this.courseCards = main.locator('article.card');
    this.emptyMessage = main.getByText('Ви ще не записані на курси.');
    this.chooseCourseLink = main.getByRole('link', { name: 'Обрати курс →' });
  }

  /** Card of one enrolled course, found by its title. */
  courseCard(title: string): Locator {
    return this.courseCards.filter({ has: this.page.getByRole('heading', { name: title }) });
  }
}
