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

    const main = page.locator('main');
    this.backToDashboardLink = main.getByRole('link', { name: '← Моє навчання' });
    this.heading = main.getByRole('heading', { level: 1 });
    this.chapterNav = main.locator('aside.chapter-nav');
    this.chapterLinks = this.chapterNav.locator('a[href^="/learn/"]');
    this.filesHeading = this.chapterNav.getByRole('heading', { name: 'Файли курсу' });
    this.fileLinks = this.chapterNav.locator('a[href*="/attachments/"]');
    // The direct child only: exercise cards are <article> elements too
    this.lesson = main.locator('.player > article');
    this.notesTab = this.lesson.getByRole('tab', { name: 'Конспект' });
    this.exercisesTab = this.lesson.getByRole('tab', { name: 'Вправи' });
    this.tabPanel = this.lesson.getByRole('tabpanel');
  }

  /** One exercise on the "Вправи" tab, found by its title. */
  exercise(title: string): ExerciseCard {
    return new ExerciseCard(
      this.tabPanel.locator('article.panel').filter({
        has: this.page.getByRole('heading', { name: title, level: 3 }),
      }),
    );
  }

  /** Download link of one course file, found by its name. */
  fileLink(name: string): Locator {
    return this.fileLinks.filter({ hasText: name });
  }
}
