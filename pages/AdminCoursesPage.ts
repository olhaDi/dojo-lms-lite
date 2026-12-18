import { type Page } from '@playwright/test';
import { Header } from './components/Header';
import { AdminCoursesLocators } from './AdminCoursesLocators';

/**
 * Admin course list: /admin/courses. Admin only.
 * Creating a course opens its page: /admin/courses/[courseId] (see AdminCoursePage).
 */
export class AdminCoursesPage extends AdminCoursesLocators {
  readonly header: Header;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
  }

  async goto() {
    await this.page.goto('/admin/courses');
  }

  /**
   * Fills the "Новий курс" form and submits it. Waits until the app opens
   * the new course's page and returns its id, to use with AdminCoursePage.goto(id).
   */
  async createCourse(data: {
    title: string;
    description?: string;
    category?: string;
    published?: boolean;
  }): Promise<string> {
    await this.titleInput.fill(data.title);
    if (data.description !== undefined) await this.descriptionInput.fill(data.description);
    if (data.category !== undefined) await this.categoryInput.fill(data.category);
    if (data.published !== undefined) await this.publishedCheckbox.setChecked(data.published);
    await this.createCourseButton.click();

    await this.page.waitForURL(/\/admin\/courses\/[^/]+$/);
    return this.page.url().split('/').pop()!;
  }

  /** Opens a course's admin page by clicking its title in the list. */
  async openCourse(title: string) {
    await this.courseLink(title).click();
  }
}
