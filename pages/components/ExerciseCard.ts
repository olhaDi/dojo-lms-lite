import { type Locator } from '@playwright/test';

/** What the browser sent and got back when a quiz answer was checked */
export type QuizNetworkExchange = {
  method: string;
  contentType: string | undefined;
  requestBody: unknown;
  status: number;
  responseBody: unknown;
};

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
  /** Option texts, in order */
  readonly optionLabels: Locator;
  /** The selected option, if any */
  readonly checkedOptions: Locator;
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
    this.optionLabels = root.getByRole('group', { name: 'Оберіть відповідь' }).locator('label');
    this.checkedOptions = root.getByRole('radio', { checked: true });
    this.checkAnswerButton = root.getByRole('button', { name: 'Перевірити відповідь' });
    this.resultMessage = root.getByRole('status');
    this.errorMessage = root.getByRole('alert');
  }

  /** Radio button of one quiz option, found by its text. */
  option(text: string): Locator {
    return this.root.getByRole('radio', { name: text, exact: true });
  }

  async chooseOption(optionText: string) {
    await this.option(optionText).check();
  }

  /** Picks a quiz option and clicks "Перевірити відповідь". */
  async answerQuiz(optionText: string) {
    await this.chooseOption(optionText);
    await this.checkAnswerButton.click();
  }

  /**
   * Answers the quiz and captures the request to .../exercises/:id/attempt
   * and its response, so the test can check what went over the network.
   */
  async answerQuizAndCaptureNetwork(optionText: string): Promise<QuizNetworkExchange> {
    const page = this.root.page();
    const isAttempt = (url: string) => url.endsWith('/attempt');
    const requestPromise = page.waitForRequest((request) => isAttempt(request.url()));
    const responsePromise = page.waitForResponse((response) => isAttempt(response.url()));

    await this.answerQuiz(optionText);
    const request = await requestPromise;
    const response = await responsePromise;

    return {
      method: request.method(),
      contentType: request.headers()['content-type'],
      requestBody: request.postDataJSON(),
      status: response.status(),
      responseBody: await response.json(),
    };
  }
}
