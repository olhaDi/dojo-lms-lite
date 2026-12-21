import { test, expect } from '@fixtures/fixtures';
import {
  createChapter,
  createCourse,
  createQuiz,
  deleteCourse,
  enrollViaApi,
  getChapter,
  submitQuizAnswer,
  updateQuiz,
  type QuizExercise,
} from '@helpers/api-helper';
import { type Student } from '@helpers/session';
import { getRandomString } from '@helpers/utils';

/**
 * Quiz (test plan item 7): wrong and correct answer, another try,
 * the result is saved.
 *
 * Server rules: grading happens on the server, the correct answer is never
 * sent to the student, the last answer is saved, and a wrong answer after
 * a correct one does not take the success away. Editing the quiz resets results.
 */

const quiz: QuizExercise = {
  title: 'Константа в JavaScript',
  prompt: 'Яке ключове слово оголошує **константу**?',
  options: ['var', 'let', 'const', 'function'],
  answer: 2,
};
const CORRECT = 'const';
const WRONG = 'let';
const WRONG_MESSAGE = 'Відповідь неправильна. Спробуйте ще раз.';
const CORRECT_MESSAGE = '✓ Правильно!';

/** Data-driven: answers the server must reject, and why */
const invalidAnswers = [
  { name: 'index out of range', answer: 4 },
  { name: 'negative index', answer: -1 },
  { name: 'not a whole number', answer: 1.5 },
  { name: 'index as a string', answer: '2' },
  { name: 'no answer', answer: null },
];

let courseId: string;
let chapterId: string;
let quizId: string;

/** The quiz as the student's player API returns it: passed (0/1) and saved_answer */
async function playerQuiz(student: Student) {
  const response = await getChapter(student.api, courseId, chapterId);
  expect(response.status()).toBe(200);
  const body = await response.json();
  return body.exercises.find((exercise: { id: string }) => exercise.id === quizId);
}

test.beforeEach(async ({ adminApi, student }) => {
  const course = await createCourse(adminApi, `Quiz ${getRandomString(8)}`, 'Курс з вправою', 'quiz', true);
  expect(course.status()).toBe(201);
  courseId = (await course.json()).id;

  const chapter = await createChapter(adminApi, courseId, {
    title: 'Змінні',
    notes: 'Конспект про змінні',
    published: true,
  });
  expect(chapter.status()).toBe(201);
  chapterId = (await chapter.json()).id;

  const exercise = await createQuiz(adminApi, courseId, chapterId, quiz);
  expect(exercise.status()).toBe(201);
  quizId = (await exercise.json()).id;

  // `student` is the same new student the test gets
  expect((await enrollViaApi(student.api, courseId)).status()).toBe(200);
});

test.afterEach(async ({ adminApi }) => {
  await deleteCourse(adminApi, courseId);
});

test.describe('Quiz in the player', () => {
  test.beforeEach(async ({ student, browserSession, learnPage }) => {
    await browserSession.useSessionOf(student.api);
    await learnPage.goto(courseId, chapterId);
    await learnPage.openExercises();
  });

  test('quiz shows the question and options, and checking needs a chosen option', async ({ learnPage }) => {
    const card = learnPage.exercise(quiz.title);

    await test.step('the card shows the title, the question and all options', async () => {
      await expect(card.title).toHaveText(quiz.title);
      await expect(card.root).toContainText('Яке ключове слово оголошує константу?');
      await expect(card.optionLabels).toHaveText(quiz.options);
    });

    await test.step('nothing is chosen, the check button is disabled, the quiz is not done', async () => {
      await expect(card.checkedOptions).toHaveCount(0);
      await expect(card.checkAnswerButton).toBeDisabled();
      await expect(card.doneBadge).toBeHidden();
    });

    await test.step('choosing an option enables the check button', async () => {
      await card.chooseOption(WRONG);
      await expect(card.checkAnswerButton).toBeEnabled();
    });
  });

  test('wrong quiz answer shows an error message and the quiz is not done', async ({
    learnPage,
    student,
  }) => {
    const card = learnPage.exercise(quiz.title);

    await test.step(`answer "${WRONG}"`, async () => {
      await card.answerQuiz(WRONG);
    });

    await test.step('the page says the answer is wrong', async () => {
      await expect(card.resultMessage).toHaveText(WRONG_MESSAGE);
      await expect(card.doneBadge).toBeHidden();
    });

    await test.step('the server saved it as not passed', async () => {
      expect((await playerQuiz(student)).passed).toBe(0);
    });
  });

  test('correct quiz answer shows success and the quiz is done', async ({ learnPage, student }) => {
    const card = learnPage.exercise(quiz.title);

    await test.step(`answer "${CORRECT}"`, async () => {
      await card.answerQuiz(CORRECT);
    });

    await test.step('the page says the answer is correct and marks the quiz done', async () => {
      await expect(card.resultMessage).toHaveText(CORRECT_MESSAGE);
      await expect(card.doneBadge).toBeVisible();
    });

    await test.step('the server saved it as passed', async () => {
      expect((await playerQuiz(student)).passed).toBe(1);
    });
  });

  test('quiz network: the browser sends only the option index and the server grades it', async ({
    learnPage,
  }) => {
    const card = learnPage.exercise(quiz.title);

    const exchange = await test.step(`answer "${CORRECT}" and capture the request`, async () => {
      return card.answerQuizAndCaptureNetwork(CORRECT);
    });

    await test.step('request: POST JSON with the option index only', async () => {
      expect(exchange.method).toBe('POST');
      expect(exchange.contentType).toBe('application/json');
      expect(exchange.requestBody).toEqual({ answer: quiz.options.indexOf(CORRECT) });
    });

    await test.step('response: 200 and the server decision', async () => {
      expect(exchange.status).toBe(200);
      expect(exchange.responseBody).toEqual({ passed: true });
    });
  });

  test('quiz network: a server error is shown to the student and nothing is saved', async ({
    learnPage,
    student,
  }) => {
    const card = learnPage.exercise(quiz.title);

    await test.step('mock the attempt endpoint with a 500 error', async () => {
      await learnPage.mockExerciseAttemptError(500, 'Сервер тимчасово недоступний');
    });

    await test.step('answer the quiz', async () => {
      await card.answerQuiz(CORRECT);
    });

    await test.step('the page shows the server error, not a result', async () => {
      await expect(card.errorMessage).toHaveText('Сервер тимчасово недоступний');
      await expect(card.resultMessage).toBeHidden();
      await expect(card.doneBadge).toBeHidden();
    });

    await test.step('the real server never got the answer', async () => {
      expect((await playerQuiz(student)).passed).toBe(0);
    });
  });

  test('quiz can be answered again after a wrong answer and then passed', async ({ learnPage }) => {
    const card = learnPage.exercise(quiz.title);

    await test.step(`first try: "${WRONG}" is wrong`, async () => {
      await card.answerQuiz(WRONG);
      await expect(card.resultMessage).toHaveText(WRONG_MESSAGE);
    });

    await test.step(`second try: "${CORRECT}" is correct`, async () => {
      await card.answerQuiz(CORRECT);
      await expect(card.resultMessage).toHaveText(CORRECT_MESSAGE);
      await expect(card.doneBadge).toBeVisible();
    });
  });

  test('quiz result is saved: after reload the quiz is done and the answer is selected', async ({
    learnPage,
  }) => {
    const card = learnPage.exercise(quiz.title);

    await test.step('pass the quiz', async () => {
      await card.answerQuiz(CORRECT);
      await expect(card.doneBadge).toBeVisible();
    });

    await test.step('reload the page', async () => {
      await learnPage.reloadExercises();
    });

    await test.step('the result and the chosen option are still there, the message is not', async () => {
      await expect(card.doneBadge).toBeVisible();
      await expect(card.option(CORRECT)).toBeChecked();
      await expect(card.resultMessage).toBeHidden();
    });
  });

  test('wrong quiz answer after success does not take the success away', async ({ learnPage }) => {
    const card = learnPage.exercise(quiz.title);

    await test.step('pass the quiz', async () => {
      await card.answerQuiz(CORRECT);
      await expect(card.doneBadge).toBeVisible();
    });

    await test.step('answer wrong: the message says so, but the quiz stays done', async () => {
      await card.answerQuiz(WRONG);
      await expect(card.resultMessage).toHaveText(WRONG_MESSAGE);
      await expect(card.doneBadge).toBeVisible();
    });

    await test.step('after reload: still done, the last (wrong) answer is selected', async () => {
      await learnPage.reloadExercises();
      await expect(card.doneBadge).toBeVisible();
      await expect(card.option(WRONG)).toBeChecked();
    });
  });
});

test.describe('Quiz API', () => {
  test('quiz API does not send the correct answer to the student and grades on the server', async ({
    student,
  }) => {
    await test.step('the player data has the options but no answer', async () => {
      const exercise = await playerQuiz(student);
      expect(exercise.title).toBe(quiz.title);
      expect(JSON.parse(exercise.options)).toEqual(quiz.options);
      expect(exercise).not.toHaveProperty('answer');
    });

    await test.step('a wrong index → passed: false', async () => {
      const wrong = await submitQuizAnswer(student.api, courseId, chapterId, quizId, 1);
      expect(wrong.status()).toBe(200);
      expect(await wrong.json()).toEqual({ passed: false });
    });

    await test.step('the correct index → passed: true', async () => {
      const correct = await submitQuizAnswer(student.api, courseId, chapterId, quizId, quiz.answer);
      expect(correct.status()).toBe(200);
      expect(await correct.json()).toEqual({ passed: true });
    });
  });

  test('quiz API saves the last answer and keeps the best result', async ({ student }) => {
    await test.step('wrong answer: not passed, answer saved', async () => {
      await submitQuizAnswer(student.api, courseId, chapterId, quizId, 0);
      expect(await playerQuiz(student)).toMatchObject({ passed: 0, saved_answer: '0' });
    });

    await test.step('correct answer: passed', async () => {
      await submitQuizAnswer(student.api, courseId, chapterId, quizId, quiz.answer);
      expect(await playerQuiz(student)).toMatchObject({ passed: 1, saved_answer: '2' });
    });

    await test.step('wrong answer again: still passed, the new answer is saved', async () => {
      await submitQuizAnswer(student.api, courseId, chapterId, quizId, 3);
      expect(await playerQuiz(student)).toMatchObject({ passed: 1, saved_answer: '3' });
    });
  });

  // Data-driven: one test per invalid answer
  for (const { name, answer } of invalidAnswers) {
    test(`quiz API rejects an invalid answer: ${name}`, async ({ student }) => {
      await test.step(`send ${JSON.stringify(answer)} → 400 "Оберіть відповідь"`, async () => {
        const response = await submitQuizAnswer(student.api, courseId, chapterId, quizId, answer);
        expect(response.status()).toBe(400);
        expect((await response.json()).error).toBe('Оберіть відповідь');
      });

      await test.step('the rejected answer is not saved as an attempt', async () => {
        expect(await playerQuiz(student)).toMatchObject({ passed: 0, saved_answer: '' });
      });
    });
  }

  test('editing the quiz resets the saved result', async ({ student, adminApi }) => {
    await test.step('the student passes the quiz', async () => {
      await submitQuizAnswer(student.api, courseId, chapterId, quizId, quiz.answer);
      expect((await playerQuiz(student)).passed).toBe(1);
    });

    await test.step('admin saves the quiz with a new question', async () => {
      const updated = await updateQuiz(adminApi, courseId, chapterId, quizId, {
        ...quiz,
        prompt: 'Яке ключове слово оголошує незмінну змінну?',
      });
      expect(updated.status()).toBe(200);
    });

    await test.step('the student\'s result is reset', async () => {
      expect(await playerQuiz(student)).toMatchObject({ passed: 0, saved_answer: '' });
    });
  });

  test('student without enrollment cannot answer the quiz', async ({ otherStudent }) => {
    await test.step('a student who is not enrolled sends the correct answer → 403', async () => {
      const response = await submitQuizAnswer(otherStudent.api, courseId, chapterId, quizId, quiz.answer);
      expect(response.status()).toBe(403);
    });
  });
});
