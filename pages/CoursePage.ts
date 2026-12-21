import { type Page } from '@playwright/test';
import { Header } from './components/Header';
import { CourseLocators } from './CourseLocators';

/** Public page of one published course: /courses/[courseId]. Drafts give 404. */
export class CoursePage extends CourseLocators {
  readonly header: Header;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
  }

  async goto(courseId: string) {
    await this.page.goto(`/courses/${courseId}`);
  }

  /** Clicks "Записатися на курс". The page then refreshes and shows "Перейти до навчання". */
  async enroll() {
    await this.enrollButton.click();
  }
}
