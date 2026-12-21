import { type Download, type Page } from '@playwright/test';
import { Header } from './components/Header';
import { LearnLocators } from './LearnLocators';

/**
 * Chapter player: /learn/[courseId]/[chapterId].
 * Needs enrollment or admin role: guests go to /sign-in,
 * signed-in users without access go to /courses.
 */
export class LearnPage extends LearnLocators {
  readonly header: Header;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
  }

  async goto(courseId: string, chapterId: string) {
    await this.page.goto(`/learn/${courseId}/${chapterId}`);
  }

  async openExercises() {
    await this.exercisesTab.click();
  }

  /** Clicks a file in "Файли курсу" and returns the browser download. */
  async downloadFile(name: string): Promise<Download> {
    const downloadPromise = this.page.waitForEvent('download');
    await this.fileLink(name).click();
    return downloadPromise;
  }
}
