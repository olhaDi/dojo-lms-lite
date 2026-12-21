import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Locators for the public page of one course: /courses/[courseId]
 * What the side panel shows depends on who opens the page:
 * guest → "Увійти для навчання", signed in → "Записатися на курс",
 * enrolled → "Перейти до навчання". Chapter titles are links only for enrolled users.
 */
export class CourseLocators extends BasePage {
  readonly backToCoursesLink: Locator;
  readonly heading: Locator;
  /** One <li> per published chapter in "Програма курсу" */
  readonly chapterItems: Locator;
  /** Chapter links: there are none until the user is enrolled */
  readonly chapterLinks: Locator;
  readonly noChaptersMessage: Locator;

  // Side panel
  readonly signInToLearnLink: Locator;
  readonly enrollButton: Locator;
  readonly startLearningLink: Locator;
  /** Error from the server after "Записатися на курс" */
  readonly enrollErrorMessage: Locator;

  constructor(page: Page) {
    super(page);

    const main = page.locator('main');
    const aside = main.locator('aside.panel');

    this.backToCoursesLink = main.getByRole('link', { name: '← Усі курси' });
    this.heading = main.getByRole('heading', { level: 1 });
    this.chapterItems = main.locator('ol.list > li');
    this.chapterLinks = this.chapterItems.getByRole('link');
    this.noChaptersMessage = main.getByText('Розділи ще готуються.');

    this.signInToLearnLink = aside.getByRole('link', { name: 'Увійти для навчання' });
    this.enrollButton = aside.getByRole('button', { name: 'Записатися на курс' });
    this.startLearningLink = aside.getByRole('link', { name: 'Перейти до навчання' });
    this.enrollErrorMessage = aside.getByRole('alert');
  }

  /** One chapter in "Програма курсу", found by its title. */
  chapterItem(title: string): Locator {
    return this.chapterItems.filter({ hasText: title });
  }
}
