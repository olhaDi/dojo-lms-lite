import { type Locator, type Page } from '@playwright/test';
import { ConfirmDialog } from './ConfirmDialog';

/**
 * Panel "Учасники (N)" on the admin course page: add a student by email,
 * see who is enrolled, revoke access. AdminCoursePage is built from such
 * parts (composition) instead of one big class with every locator.
 */
export class StudentsPanel {
  readonly root: Locator;
  /** Heading "Учасники (N)", N is the number of students */
  readonly heading: Locator;
  readonly emailInput: Locator;
  readonly addButton: Locator;
  /** One <li> per student: name, email and "Відкликати доступ" */
  readonly items: Locator;
  /** Error from the server, e.g. an unknown email */
  readonly errorMessage: Locator;
  /** confirm() shown before revoking access */
  readonly confirmDialog: ConfirmDialog;

  constructor(root: Locator, page: Page) {
    this.root = root;
    this.heading = root.getByRole('heading', { level: 2 });
    this.emailInput = root.getByLabel('Email студента');
    this.addButton = root.getByRole('button', { name: 'Додати учасника' });
    this.items = root.getByRole('listitem');
    // The add form's error, not one from a revoke form inside a list item
    this.errorMessage = root
      .locator('form')
      .filter({ has: page.getByLabel('Email студента') })
      .getByRole('alert');
    this.confirmDialog = new ConfirmDialog(page);
  }

  /** One student in the list, found by email. */
  item(email: string): Locator {
    return this.items.filter({ hasText: email });
  }

  async add(email: string) {
    await this.emailInput.fill(email);
    await this.addButton.click();
  }

  /**
   * Clicks "Відкликати доступ" and answers the confirm() window:
   * OK by default, Cancel with accept = false. Returns the window's text.
   */
  async remove(email: string, accept = true): Promise<string> {
    return this.confirmDialog.handle(
      () => this.item(email).getByRole('button', { name: 'Відкликати доступ' }).click(),
      accept,
    );
  }
}
