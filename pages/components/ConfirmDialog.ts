import { type Page } from '@playwright/test';

/**
 * The browser's confirm() window. The app asks before destructive actions:
 * "Відкликати доступ для <email>?", "Видалити <file>?", deleting a course.
 * Playwright dismisses dialogs by default, so they must be handled explicitly.
 */
export class ConfirmDialog {
  private readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Runs an action that opens confirm(), clicks OK (accept) or Cancel,
   * and returns the dialog's text to check in the test.
   */
  async handle(action: () => Promise<void>, accept = true): Promise<string> {
    const dialogPromise = this.page.waitForEvent('dialog');
    const actionPromise = action();
    const dialog = await dialogPromise;
    const message = dialog.message();
    if (accept) {
      await dialog.accept();
    } else {
      await dialog.dismiss();
    }
    await actionPromise;
    return message;
  }
}
