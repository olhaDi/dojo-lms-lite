import { type Page } from '@playwright/test';
import { Header } from './components/Header';
import { ConfirmDialog } from './components/ConfirmDialog';
import { StudentsPanel } from './components/StudentsPanel';
import { AdminCourseLocators } from './AdminCourseLocators';

/**
 * One course in the admin area: /admin/courses/[courseId]
 * Admin only: other users are redirected away.
 *
 * Composition: the page is built from parts. Header and StudentsPanel are
 * separate classes, so a test reads adminCoursePage.students.add(email).
 */
export class AdminCoursePage extends AdminCourseLocators {
  readonly header: Header;
  /** Panel "Учасники" */
  readonly students: StudentsPanel;
  /** confirm() shown before deleting the course */
  readonly confirmDialog: ConfirmDialog;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
    this.students = new StudentsPanel(this.studentsPanel, page);
    this.confirmDialog = new ConfirmDialog(page);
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

  /** Deletes the course: answers the confirm() window and returns its text. The app then opens /admin/courses. */
  async deleteCourse(accept = true): Promise<string> {
    return this.confirmDialog.handle(() => this.deleteCourseButton.click(), accept);
  }
}
