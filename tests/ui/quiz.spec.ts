import { test as base, expect } from '@fixtures/course-fixtures';
import { type ExerciseCard } from '@pages/components/ExerciseCard';
import { playerQuiz } from '@helpers/quiz-helper';
import { quiz, CORRECT, WRONG, WRONG_MESSAGE, CORRECT_MESSAGE } from '@data/quiz';

/**
 * Quiz in the player (test plan item 7): wrong and correct answer, another try,
 * the saved result, and what goes over the network. API-only checks are in tests/api/quiz.spec.ts.
 */

const test = base.extend<{
  /** The quiz card in the player, opened in the browser as the `student` on the "Вправи" tab */
  quizCard: ExerciseCard;
}>({
  quizCard: async ({ quizCourse, student, browserSession, learnPage }, use) => {
    await browserSession.useSessionOf(student.api);
    await learnPage.goto(quizCourse.courseId, quizCourse.chapterId);
    await learnPage.openExercises();
    await use(learnPage.exercise(quiz.title));
  },
});

test.describe('Quiz in the player', () => {
  test(
    'QUIZ-001 quiz shows the question and options, and checking needs a chosen option',
    { tag: ['@quiz', '@regression', '@student'] },
    async ({ quizCard }) => {
      await test.step('1. the card shows the title, the question and all options', async () => {
        await expect(quizCard.title).toHaveText(quiz.title);
        await expect(quizCard.root).toContainText('Яке ключове слово оголошує константу?');
        await expect(quizCard.optionLabels).toHaveText(quiz.options);
      });

      await test.step('2. nothing is chosen, the check button is disabled, the quiz is not done', async () => {
        await expect(quizCard.checkedOptions).toHaveCount(0);
        await expect(quizCard.checkAnswerButton).toBeDisabled();
        await expect(quizCard.doneBadge).toBeHidden();
      });

      await test.step('3. choosing an option enables the check button', async () => {
        await quizCard.chooseOption(WRONG);
        await expect(quizCard.checkAnswerButton).toBeEnabled();
      });
    },
  );

  test(
    'QUIZ-002 wrong quiz answer shows an error message and the quiz is not done',
    { tag: ['@quiz', '@regression', '@student'] },
    async ({ quizCard, quizCourse, student }) => {
      await test.step(`1. answer "${WRONG}"`, async () => {
        await quizCard.answerQuiz(WRONG);
      });

      await test.step('2. the page says the answer is wrong', async () => {
        await expect(quizCard.resultMessage).toHaveText(WRONG_MESSAGE);
        await expect(quizCard.doneBadge).toBeHidden();
      });

      await test.step('3. the server saved it as not passed', async () => {
        expect((await playerQuiz(student, quizCourse)).passed).toBe(0);
      });
    },
  );

  test(
    'QUIZ-003 correct quiz answer shows success and the quiz is done',
    { tag: ['@quiz', '@smoke', '@student'] },
    async ({ quizCard, quizCourse, student }) => {
      await test.step(`1. answer "${CORRECT}"`, async () => {
        await quizCard.answerQuiz(CORRECT);
      });

      await test.step('2. the page says the answer is correct and marks the quiz done', async () => {
        await expect(quizCard.resultMessage).toHaveText(CORRECT_MESSAGE);
        await expect(quizCard.doneBadge).toBeVisible();
      });

      await test.step('3. the server saved it as passed', async () => {
        expect((await playerQuiz(student, quizCourse)).passed).toBe(1);
      });
    },
  );

  test(
    'QUIZ-004 quiz network: the browser sends only the option index and the server grades it',
    { tag: ['@quiz', '@regression', '@student'] },
    async ({ quizCard }) => {
      const exchange = await test.step(`1. answer "${CORRECT}" and capture the request`, async () => {
        return quizCard.answerQuizAndCaptureNetwork(CORRECT);
      });

      await test.step('2. request: POST JSON with the option index only', async () => {
        expect(exchange.method).toBe('POST');
        expect(exchange.contentType).toBe('application/json');
        expect(exchange.requestBody).toEqual({ answer: quiz.options.indexOf(CORRECT) });
      });

      await test.step('3. response: 200 and the server decision', async () => {
        expect(exchange.status).toBe(200);
        expect(exchange.responseBody).toEqual({ passed: true });
      });
    },
  );

  test(
    'QUIZ-005 quiz network: a server error is shown to the student and nothing is saved',
    { tag: ['@quiz', '@regression', '@student'] },
    async ({ quizCard, learnPage, quizCourse, student }) => {
      await test.step('1. mock the attempt endpoint with a 500 error', async () => {
        await learnPage.mockExerciseAttemptError(500, 'Сервер тимчасово недоступний');
      });

      await test.step('2. answer the quiz', async () => {
        await quizCard.answerQuiz(CORRECT);
      });

      await test.step('3. the page shows the server error, not a result', async () => {
        await expect(quizCard.errorMessage).toHaveText('Сервер тимчасово недоступний');
        await expect(quizCard.resultMessage).toBeHidden();
        await expect(quizCard.doneBadge).toBeHidden();
      });

      await test.step('4. the real server never got the answer', async () => {
        expect((await playerQuiz(student, quizCourse)).passed).toBe(0);
      });
    },
  );

  test(
    'QUIZ-006 quiz can be answered again after a wrong answer and then passed',
    { tag: ['@quiz', '@smoke', '@student'] },
    async ({ quizCard }) => {
      await test.step(`1. first try: "${WRONG}" is wrong`, async () => {
        await quizCard.answerQuiz(WRONG);
        await expect(quizCard.resultMessage).toHaveText(WRONG_MESSAGE);
      });

      await test.step(`2. second try: "${CORRECT}" is correct`, async () => {
        await quizCard.answerQuiz(CORRECT);
        await expect(quizCard.resultMessage).toHaveText(CORRECT_MESSAGE);
        await expect(quizCard.doneBadge).toBeVisible();
      });
    },
  );

  test(
    'QUIZ-007 quiz result is saved: after reload the quiz is done and the answer is selected',
    { tag: ['@quiz', '@regression', '@student'] },
    async ({ quizCard, learnPage }) => {
      await test.step('1. pass the quiz', async () => {
        await quizCard.answerQuiz(CORRECT);
        await expect(quizCard.doneBadge).toBeVisible();
      });

      await test.step('2. reload the page', async () => {
        await learnPage.reloadExercises();
      });

      await test.step('3. the result and the chosen option are still there, the message is not', async () => {
        await expect(quizCard.doneBadge).toBeVisible();
        await expect(quizCard.option(CORRECT)).toBeChecked();
        await expect(quizCard.resultMessage).toBeHidden();
      });
    },
  );

  test(
    'QUIZ-008 wrong quiz answer after success does not take the success away',
    { tag: ['@quiz', '@regression', '@student'] },
    async ({ quizCard, learnPage }) => {
      await test.step('1. pass the quiz', async () => {
        await quizCard.answerQuiz(CORRECT);
        await expect(quizCard.doneBadge).toBeVisible();
      });

      await test.step('2. answer wrong: the message says so, but the quiz stays done', async () => {
        await quizCard.answerQuiz(WRONG);
        await expect(quizCard.resultMessage).toHaveText(WRONG_MESSAGE);
        await expect(quizCard.doneBadge).toBeVisible();
      });

      await test.step('3. after reload: still done, the last (wrong) answer is selected', async () => {
        await learnPage.reloadExercises();
        await expect(quizCard.doneBadge).toBeVisible();
        await expect(quizCard.option(WRONG)).toBeChecked();
      });
    },
  );
});
