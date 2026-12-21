import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** Locators for the course catalog: /courses */
export class CoursesLocators extends BasePage {
  readonly heading: Locator;
  readonly searchInput: Locator;
  readonly categorySelect: Locator;
  readonly searchButton: Locator;
  readonly resetLink: Locator;
  readonly courseCards: Locator;
  readonly emptyMessage: Locator;

  constructor(page: Page) {
    super(page);

    const main = page.locator('main');
    this.heading = main.getByRole('heading', { name: 'Курси', level: 1 });
    this.searchInput = main.getByRole('searchbox', { name: 'Пошук' });
    this.categorySelect = main.getByRole('combobox', { name: 'Категорія' });
    this.searchButton = main.getByRole('button', { name: 'Знайти', exact: true });
    this.resetLink = main.getByRole('link', { name: 'Скинути', exact: true });
    this.courseCards = main.locator('article.card');
    this.emptyMessage = main.getByText('Курсів не знайдено. Спробуйте інший запит.');
  }

  /** Card of one course in the catalog, found by its title. */
  courseCard(title: string): Locator {
    return this.courseCards.filter({ hasText: title });
  }
}
