# Example: locators class (`pages/DashboardLocators.ts`)

```typescript
import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** Locators for the student's learning space: /dashboard */
export class DashboardLocators extends BasePage {
  readonly heading: Locator;
  readonly welcomeText: Locator;
  /** One article (card) per enrolled course */
  readonly courseCards: Locator;
  /** "Ви ще не записані на курси." when there are no enrollments */
  readonly emptyMessage: Locator;
  readonly chooseCourseLink: Locator;

  constructor(page: Page) {
    super(page);

    // Scoped to this.main (from BasePage): the header repeats some links
    this.heading = this.main.getByRole('heading', { name: 'Моє навчання', level: 1 });
    this.welcomeText = this.main.getByText(/^Вітаємо,/);
    this.courseCards = this.main.getByRole('article');
    this.emptyMessage = this.main.getByText('Ви ще не записані на курси.');
    this.chooseCourseLink = this.main.getByRole('link', { name: 'Обрати курс →' });
  }

  /** Card of one enrolled course, found by its title (a value, so a method, not a field). */
  courseCard(title: string): Locator {
    return this.courseCards.filter({ has: this.page.getByRole('heading', { name: title }) });
  }
}
```
