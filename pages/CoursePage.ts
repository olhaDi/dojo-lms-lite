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

  /** Clicks "Перейти до навчання": opens the first chapter in the player. */
  async startLearning() {
    await this.startLearningLink.click();
  }

  /**
   * Enrolls and captures what the browser got from the server for
   * POST /api/courses/:id/enroll, so the test can check the network exchange.
   */
  async enrollAndCaptureResponse(): Promise<{ method: string; status: number; body: unknown }> {
    const responsePromise = this.page.waitForResponse((response) =>
      /\/api\/courses\/[^/]+\/enroll$/.test(response.url()),
    );
    await this.enroll();
    const response = await responsePromise;
    return {
      method: response.request().method(),
      status: response.status(),
      body: await response.json(),
    };
  }
}
