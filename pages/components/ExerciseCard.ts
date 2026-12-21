import { type Locator } from '@playwright/test';

/**
 * One exercise card on the "Вправи" tab of the chapter player.
 * Every card has its own button and its own result message.
 */
export class ExerciseCard {
  readonly root: Locator;
  readonly title: Locator;
  /** "✓ Виконано": shown once the exercise has been passed */
  readonly doneBadge: Locator;

  // QUIZ
  /** Radio buttons, one per option */
  readonly options: Locator;
  readonly checkAnswerButton: Locator;
  /** "✓ Правильно!" or "Відповідь неправильна. Спробуйте ще раз." */
  readonly resultMessage: Locator;
  /** Error from the server */
  readonly errorMessage: Locator;

  constructor(root: Locator) {
    this.root = root;
    this.title = root.getByRole('heading', { level: 3 });
    this.doneBadge = root.getByText('✓ Виконано', { exact: true });

    this.options = root.getByRole('radio');
    this.checkAnswerButton = root.getByRole('button', { name: 'Перевірити відповідь' });
    this.resultMessage = root.getByRole('status');
    this.errorMessage = root.getByRole('alert');
  }

  /** Radio button of one quiz option, found by its text. */
  option(text: string): Locator {
    return this.root.getByRole('radio', { name: text, exact: true });
  }

  /** Picks a quiz option and clicks "Перевірити відповідь". */
  async answerQuiz(optionText: string) {
    await this.option(optionText).check();
    await this.checkAnswerButton.click();
  }
}
