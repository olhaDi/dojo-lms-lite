import { type Page } from '@playwright/test';
import { Header } from './components/Header';
import { DashboardLocators } from './DashboardLocators';

/** Student's learning space: /dashboard. Requires sign-in, otherwise redirects to /sign-in. */
export class DashboardPage extends DashboardLocators {
  readonly header: Header;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
  }

  async goto() {
    await this.page.goto('/dashboard');
  }
}
