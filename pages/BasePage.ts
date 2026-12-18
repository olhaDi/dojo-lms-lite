import { type Page } from '@playwright/test';

/** Shared by every page: holds the Playwright page and actions that work anywhere. */
export class BasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /** Reloads the current page, e.g. to see a sign-in done through the API. */
  async reload() {
    await this.page.reload();
  }
}
