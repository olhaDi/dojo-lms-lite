import { type Locator, type Page } from '@playwright/test';

/**
 * Shared by every page: holds the Playwright page and actions that work anywhere.
 *
 * Design: page objects hold public locators and actions, never expect().
 * Assertions stay in the tests, so a test shows what it checks.
 */
export class BasePage {
  readonly page: Page;
  /** Main content of any page, below the header */
  readonly main: Locator;

  constructor(page: Page) {
    this.page = page;
    this.main = page.locator('main');
  }

  /** Reloads the current page, e.g. to see a sign-in done through the API. */
  async reload() {
    await this.page.reload();
  }

  /**
   * Opens any path of the app and waits until its scripts have run.
   * Returns the HTTP status of the page.
   */
  async openPath(path: string): Promise<number | undefined> {
    const response = await this.page.goto(path);
    await this.page.waitForLoadState('load');
    await this.main.waitFor();
    return response?.status();
  }

  /**
   * Whether a form field passes the browser's own checks (required, minlength, type=email).
   * A form with an invalid field is not sent: the browser shows its own hint instead.
   */
  async isValid(field: Locator): Promise<boolean> {
    return field.evaluate((element: HTMLInputElement) => element.checkValidity());
  }

  /** Test utility: makes the page print an error to the console. */
  async logConsoleError(text: string) {
    await this.page.evaluate((message) => console.error(message), text);
  }

  /** Test utility: makes the page throw an exception that nothing catches. */
  async throwUncaughtError(text: string) {
    await this.page.evaluate((message) => {
      setTimeout(() => {
        throw new Error(message);
      });
    }, text);
  }
}
