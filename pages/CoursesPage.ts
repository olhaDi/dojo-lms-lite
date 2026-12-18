import { type Page } from '@playwright/test';
import { Header } from './components/Header';
import { CoursesLocators } from './CoursesLocators';

/** Course catalog: /courses (the app's home page redirects here). */
export class CoursesPage extends CoursesLocators {
  readonly header: Header;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
  }

  async goto() {
    await this.page.goto('/courses');
  }

  async search(text: string) {
    await this.searchInput.fill(text);
    await this.searchButton.click();
  }
}
