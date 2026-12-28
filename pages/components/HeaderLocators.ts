import { type Locator, type Page } from '@playwright/test';

/**
 * Locators for the top navigation bar, shared by every page.
 * Which links are visible depends on who is signed in.
 */
export class HeaderLocators {
  readonly nav: Locator;

  // Always visible
  readonly brandLink: Locator;
  readonly coursesLink: Locator;

  // Guest only
  readonly signInLink: Locator;
  readonly signUpLink: Locator;

  // Signed-in only
  readonly myLearningLink: Locator;
  /** User's display name, e.g. "Студент" or "Адміністратор" */
  readonly userName: Locator;
  readonly signOutButton: Locator;

  // Admin only
  readonly manageCoursesLink: Locator;

  constructor(page: Page) {
    this.nav = page.getByRole('navigation', { name: 'Головна навігація' });

    this.brandLink = this.nav.getByRole('link', { name: 'dojo .lms lite' });
    this.coursesLink = this.nav.getByRole('link', { name: 'Курси', exact: true });

    this.signInLink = this.nav.getByRole('link', { name: 'Увійти', exact: true });
    this.signUpLink = this.nav.getByRole('link', { name: 'Зареєструватися', exact: true });

    this.myLearningLink = this.nav.getByRole('link', { name: 'Моє навчання', exact: true });
    // Plain text with no role or label: a CSS class is the only hook
    this.userName = this.nav.locator('.username');
    this.signOutButton = this.nav.getByRole('button', { name: 'Вийти', exact: true });

    this.manageCoursesLink = this.nav.getByRole('link', { name: 'Керування курсами', exact: true });
  }
}
