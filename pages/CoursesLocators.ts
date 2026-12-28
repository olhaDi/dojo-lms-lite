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

    this.heading = this.main.getByRole('heading', { name: 'Курси', level: 1 });
    this.searchInput = this.main.getByRole('searchbox', { name: 'Пошук' });
    this.categorySelect = this.main.getByRole('combobox', { name: 'Категорія' });
    this.searchButton = this.main.getByRole('button', { name: 'Знайти', exact: true });
    this.resetLink = this.main.getByRole('link', { name: 'Скинути', exact: true });
    this.courseCards = this.main.getByRole('article');
    this.emptyMessage = this.main.getByText('Курсів не знайдено. Спробуйте інший запит.');
  }

  /** Card of one course in the catalog, found by its title. */
  courseCard(title: string): Locator {
    return this.courseCards.filter({ hasText: title });
  }
}
