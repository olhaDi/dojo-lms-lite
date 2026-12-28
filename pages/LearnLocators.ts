import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { ExerciseCard } from './components/ExerciseCard';

/** Locators for the chapter player: /learn/[courseId]/[chapterId] */
export class LearnLocators extends BasePage {
  readonly backToDashboardLink: Locator;
  /** The chapter title */
  readonly heading: Locator;
  /** Left column: chapter list and course files */
  readonly chapterNav: Locator;
  readonly chapterLinks: Locator;
  /** "Файли курсу": shown only when the course has files */
  readonly filesHeading: Locator;
  /** Download links; the text is "<file name> ↓" */
  readonly fileLinks: Locator;
  /** The lesson: tabs, notes, exercises */
  readonly lesson: Locator;
  /** Tabs above the lesson: Конспект, Відео, ДЗ, Вправи */
  readonly notesTab: Locator;
  readonly exercisesTab: Locator;
  /** Content of the selected tab */
  readonly tabPanel: Locator;

  constructor(page: Page) {
    super(page);

    this.backToDashboardLink = this.main.getByRole('link', { name: '← Моє навчання' });
    this.heading = this.main.getByRole('heading', { level: 1 });
    this.chapterNav = this.main.getByRole('complementary');
    this.chapterLinks = this.chapterNav.locator('a[href^="/learn/"]');
    this.filesHeading = this.chapterNav.getByRole('heading', { name: 'Файли курсу' });
    this.fileLinks = this.chapterNav.locator('a[href*="/attachments/"]');
    // Exercise cards are articles too: the lesson is the one with the chapter's <h1>
    this.lesson = this.main.getByRole('article').filter({ has: page.getByRole('heading', { level: 1 }) });
    this.notesTab = this.lesson.getByRole('tab', { name: 'Конспект' });
    this.exercisesTab = this.lesson.getByRole('tab', { name: 'Вправи' });
    this.tabPanel = this.lesson.getByRole('tabpanel');
  }

  /** One exercise on the "Вправи" tab, found by its title. */
  exercise(title: string): ExerciseCard {
    return new ExerciseCard(
      this.tabPanel.getByRole('article').filter({
        has: this.page.getByRole('heading', { name: title, level: 3 }),
      }),
    );
  }

  /** Download link of one course file, found by its name. */
  fileLink(name: string): Locator {
    return this.fileLinks.filter({ hasText: name });
  }
}
