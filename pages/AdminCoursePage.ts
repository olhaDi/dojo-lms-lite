import { type Page } from '@playwright/test';
import { Header } from './components/Header';
import { AdminCourseLocators } from './AdminCourseLocators';

/**
 * One course in the admin area: /admin/courses/[courseId]
 * Admin only: other users are redirected away.
 */
export class AdminCoursePage extends AdminCourseLocators {
  readonly header: Header;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
  }

  /** Course ids differ per database, so pass the id of a course that exists. */
  async goto(courseId: string) {
    await this.page.goto(`/admin/courses/${courseId}`);
  }

  /** Fills only the fields that are given, then saves. */
  async editCourse(data: {
    title?: string;
    description?: string;
    category?: string;
    published?: boolean;
  }) {
    if (data.title !== undefined) await this.titleInput.fill(data.title);
    if (data.description !== undefined) await this.descriptionInput.fill(data.description);
    if (data.category !== undefined) await this.categoryInput.fill(data.category);
    if (data.published !== undefined) await this.publishedCheckbox.setChecked(data.published);
    await this.saveCourseButton.click();
  }

  async addStudent(email: string) {
    await this.studentEmailInput.fill(email);
    await this.addStudentButton.click();
  }

  /** Revokes a student's access. Accepts the browser's confirm() dialog. */
  async removeStudent(email: string) {
    this.page.once('dialog', (dialog) => dialog.accept());
    await this.studentItem(email).getByRole('button', { name: 'Відкликати доступ' }).click();
  }

  /** Deletes the course. Accepts the confirm() dialog; the app then opens /admin/courses. */
  async deleteCourse() {
    this.page.once('dialog', (dialog) => dialog.accept());
    await this.deleteCourseButton.click();
  }
}
