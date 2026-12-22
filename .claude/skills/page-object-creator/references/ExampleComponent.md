# Example: component (`pages/components/StudentsPanel.ts`)

A part of a page with its own controls. It gets its root locator from the page and scopes everything to it.

```typescript
import { type Locator, type Page } from '@playwright/test';
import { ConfirmDialog } from './ConfirmDialog';

/** Panel "Учасники (N)" on the admin course page. */
export class StudentsPanel {
  readonly root: Locator;
  /** Heading "Учасники (N)", N is the number of students */
  readonly heading: Locator;
  readonly emailInput: Locator;
  readonly addButton: Locator;
  readonly items: Locator;
  readonly errorMessage: Locator;
  /** Components can be composed too */
  readonly confirmDialog: ConfirmDialog;

  constructor(root: Locator, page: Page) {
    this.root = root;
    this.heading = root.getByRole('heading', { level: 2 });
    this.emailInput = root.getByLabel('Email студента');
    this.addButton = root.getByRole('button', { name: 'Додати учасника' });
    this.items = root.locator('ul.list > li');
    this.errorMessage = root.locator(':scope > form').getByRole('alert');
    this.confirmDialog = new ConfirmDialog(page);
  }

  item(email: string): Locator {
    return this.items.filter({ hasText: email });
  }

  async add(email: string) {
    await this.emailInput.fill(email);
    await this.addButton.click();
  }

  /** Answers the confirm() window (OK by default) and returns its text. */
  async remove(email: string, accept = true): Promise<string> {
    return this.confirmDialog.handle(
      () => this.item(email).getByRole('button', { name: 'Відкликати доступ' }).click(),
      accept,
    );
  }
}
```

The page creates it from the panel locator:

```typescript
// pages/AdminCourseLocators.ts
this.studentsPanel = main.locator('section.panel').filter({
  has: page.getByRole('heading', { name: /^Учасники/, level: 2 }),
});

// pages/AdminCoursePage.ts
readonly students: StudentsPanel;
// in the constructor:
this.students = new StudentsPanel(this.studentsPanel, page);
```

A test then reads `await adminCoursePage.students.add(email)` and
`await expect(adminCoursePage.students.heading).toHaveText('Учасники (1)')`.
