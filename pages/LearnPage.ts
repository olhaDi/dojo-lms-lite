import { readFile } from 'node:fs/promises';
import { type Page } from '@playwright/test';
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

  /** Reloads the player and opens "Вправи" again (the notes tab opens by default). */
  async reloadExercises() {
    await this.reload();
    await this.openExercises();
  }

  /**
   * Clicks a file in "Файли курсу" and returns what the browser downloaded:
   * the file name it suggests and the file content.
   */
  async downloadFile(name: string): Promise<{ fileName: string; content: string }> {
    const downloadPromise = this.page.waitForEvent('download');
    await this.fileLink(name).click();
    const download = await downloadPromise;
    return {
      fileName: download.suggestedFilename(),
      content: await readFile(await download.path(), 'utf-8'),
    };
  }

  /**
   * Network mock: answers every exercise attempt with an error, so the request
   * never reaches the real server. Lets a test see how the page shows server errors.
   */
  async mockExerciseAttemptError(status: number, error: string) {
    await this.page.route('**/exercises/*/attempt', (route) =>
      route.fulfill({ status, json: { error } }),
    );
  }
}
