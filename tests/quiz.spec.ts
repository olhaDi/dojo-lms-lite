import { type APIRequestContext } from '@playwright/test';
import { test, expect } from './fixtures/fixtures';
import {
  createChapter,
  createCourse,
  createQuiz,
  deleteCourse,
  enrollViaApi,
  getChapter,
  signInViaApiAsAdmin,
  submitQuizAnswer,
  updateQuiz,
  type QuizExercise,
} from './helpers/api-helper';
import { BASE_URL, registerStudent, useSession, type Student } from './helpers/session';
import { getRandomString } from './helpers/utils';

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

let admin: APIRequestContext;
let student: Student;
let courseId: string;
let chapterId: string;
let quizId: string;

/** One exercise of the chapter as the student's player API returns it. */
async function playerQuiz() {
  const response = await getChapter(student.api, courseId, chapterId);
  expect(response.status()).toBe(200);
  const body = await response.json();
  return body.exercises.find((e: { id: string }) => e.id === quizId);
}

test.beforeAll(async ({ playwright }) => {
  // One admin sign-in for the whole file: the app limits sign-ins per email
  admin = await playwright.request.newContext({ baseURL: BASE_URL });
  expect((await signInViaApiAsAdmin(admin)).status()).toBe(200);
});

test.beforeEach(async ({ playwright }) => {
  const course = await createCourse(admin, `Quiz ${getRandomString(8)}`, 'Курс з вправою', 'quiz', true);
  expect(course.status()).toBe(201);
  courseId = (await course.json()).id;

  const chapter = await createChapter(admin, courseId, {
    title: 'Змінні',
    notes: 'Конспект про змінні',
    published: true,
  });
  expect(chapter.status()).toBe(201);
  chapterId = (await chapter.json()).id;

  const exercise = await createQuiz(admin, courseId, chapterId, quiz);
  expect(exercise.status()).toBe(201);
  quizId = (await exercise.json()).id;

  student = await registerStudent(playwright);
  expect((await enrollViaApi(student.api, courseId)).status()).toBe(200);
});

test.afterEach(async () => {
  await deleteCourse(admin, courseId);
  await student.api.dispose();
});

test.afterAll(async () => {
  await admin.dispose();
});

test.describe('Quiz in the player', () => {
  test.beforeEach(async ({ page, learnPage }) => {
    await useSession(page, student.api);
    await learnPage.goto(courseId, chapterId);
    await learnPage.openExercises();
  });

  test('shows the question and options; checking needs a chosen option', async ({ learnPage }) => {
    const card = learnPage.exercise(quiz.title);

    await expect(card.title).toHaveText(quiz.title);
    await expect(card.root).toContainText('Яке ключове слово оголошує константу?');
    await expect(card.options).toHaveCount(quiz.options.length);
    for (const option of quiz.options) await expect(card.option(option)).not.toBeChecked();
    await expect(card.checkAnswerButton).toBeDisabled();
    await expect(card.doneBadge).toBeHidden();

    await card.option(WRONG).check();
    await expect(card.checkAnswerButton).toBeEnabled();
  });

  test('wrong answer: error message, quiz is not done', async ({ learnPage }) => {
    const card = learnPage.exercise(quiz.title);

    await card.answerQuiz(WRONG);

    await expect(card.resultMessage).toHaveText(WRONG_MESSAGE);
    await expect(card.doneBadge).toBeHidden();
    expect((await playerQuiz()).passed).toBe(0);
  });

  test('correct answer: success message, quiz is done', async ({ learnPage }) => {
    const card = learnPage.exercise(quiz.title);

    await card.answerQuiz(CORRECT);

    await expect(card.resultMessage).toHaveText(CORRECT_MESSAGE);
    await expect(card.doneBadge).toBeVisible();
    expect((await playerQuiz()).passed).toBe(1);
  });

  test('network: the browser sends only the option index, the server decides', async ({
    learnPage,
    page,
  }) => {
    const card = learnPage.exercise(quiz.title);
    const attemptUrl = `/api/courses/${courseId}/chapters/${chapterId}/exercises/${quizId}/attempt`;

    // Start waiting before the click, so the request is not missed
    const requestPromise = page.waitForRequest(
      (request) => request.url().endsWith(attemptUrl) && request.method() === 'POST',
    );
    const responsePromise = page.waitForResponse((response) => response.url().endsWith(attemptUrl));
    await card.answerQuiz(CORRECT);
    const request = await requestPromise;
    const response = await responsePromise;

    expect(request.postDataJSON()).toEqual({ answer: quiz.options.indexOf(CORRECT) });
    expect(request.headers()['content-type']).toBe('application/json');
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ passed: true });
  });

  test('network: a server error is shown to the student', async ({ learnPage, page }) => {
    const card = learnPage.exercise(quiz.title);

    // Mock the attempt endpoint: the request never reaches the real server
    await page.route('**/exercises/*/attempt', (route) =>
      route.fulfill({ status: 500, json: { error: 'Сервер тимчасово недоступний' } }),
    );
    await card.answerQuiz(CORRECT);

    await expect(card.errorMessage).toHaveText('Сервер тимчасово недоступний');
    await expect(card.resultMessage).toBeHidden();
    await expect(card.doneBadge).toBeHidden();
    // Nothing was saved, because the request was intercepted
    expect((await playerQuiz()).passed).toBe(0);
  });

  test('another try after a wrong answer can pass', async ({ learnPage }) => {
    const card = learnPage.exercise(quiz.title);

    await card.answerQuiz(WRONG);
    await expect(card.resultMessage).toHaveText(WRONG_MESSAGE);

    await card.answerQuiz(CORRECT);
    await expect(card.resultMessage).toHaveText(CORRECT_MESSAGE);
    await expect(card.doneBadge).toBeVisible();
  });

  test('result is saved: after reload the quiz is done and the answer is selected', async ({
    learnPage,
  }) => {
    const card = learnPage.exercise(quiz.title);
    await card.answerQuiz(CORRECT);
    await expect(card.doneBadge).toBeVisible();

    await learnPage.reload();
    await learnPage.openExercises();

    await expect(card.doneBadge).toBeVisible();
    await expect(card.option(CORRECT)).toBeChecked();
    // The message is not saved, only the result
    await expect(card.resultMessage).toBeHidden();
  });

  test('a wrong answer after success does not take the success away', async ({ learnPage }) => {
    const card = learnPage.exercise(quiz.title);
    await card.answerQuiz(CORRECT);
    await expect(card.doneBadge).toBeVisible();

    await card.answerQuiz(WRONG);
    await expect(card.resultMessage).toHaveText(WRONG_MESSAGE);
    await expect(card.doneBadge).toBeVisible();

    // After reload: still done, and the last answer (the wrong one) is selected
    await learnPage.reload();
    await learnPage.openExercises();
    await expect(card.doneBadge).toBeVisible();
    await expect(card.option(WRONG)).toBeChecked();
  });
});

test.describe('Quiz API', () => {
  test('grading is on the server and the correct answer is not sent to the student', async () => {
    const exercise = await playerQuiz();
    expect(exercise.title).toBe(quiz.title);
    expect(JSON.parse(exercise.options)).toEqual(quiz.options);
    expect(exercise).not.toHaveProperty('answer');

    const wrong = await submitQuizAnswer(student.api, courseId, chapterId, quizId, 1);
    expect(wrong.status()).toBe(200);
    expect(await wrong.json()).toEqual({ passed: false });

    const correct = await submitQuizAnswer(student.api, courseId, chapterId, quizId, quiz.answer);
    expect(correct.status()).toBe(200);
    expect(await correct.json()).toEqual({ passed: true });
  });

  test('saves the last answer and keeps the best result', async () => {
    await submitQuizAnswer(student.api, courseId, chapterId, quizId, 0);
    expect(await playerQuiz()).toMatchObject({ passed: 0, saved_answer: '0' });

    await submitQuizAnswer(student.api, courseId, chapterId, quizId, quiz.answer);
    expect(await playerQuiz()).toMatchObject({ passed: 1, saved_answer: '2' });

    await submitQuizAnswer(student.api, courseId, chapterId, quizId, 3);
    expect(await playerQuiz()).toMatchObject({ passed: 1, saved_answer: '3' });
  });

  for (const [name, answer] of [
    ['index out of range', 4],
    ['negative index', -1],
    ['not a whole number', 1.5],
    ['index as a string', '2'],
    ['no answer', null],
  ] as const) {
    test(`rejects an invalid answer: ${name}`, async () => {
      const response = await submitQuizAnswer(student.api, courseId, chapterId, quizId, answer);

      expect(response.status()).toBe(400);
      expect((await response.json()).error).toBe('Оберіть відповідь');
      // A rejected answer is not saved as an attempt
      expect(await playerQuiz()).toMatchObject({ passed: 0, saved_answer: '' });
    });
  }

  test('editing the quiz resets the saved result', async () => {
    await submitQuizAnswer(student.api, courseId, chapterId, quizId, quiz.answer);
    expect((await playerQuiz()).passed).toBe(1);

    const updated = await updateQuiz(admin, courseId, chapterId, quizId, {
      ...quiz,
      prompt: 'Яке ключове слово оголошує незмінну змінну?',
    });
    expect(updated.status()).toBe(200);

    expect(await playerQuiz()).toMatchObject({ passed: 0, saved_answer: '' });
  });

  test('a student without enrollment cannot answer', async ({ playwright }) => {
    const outsider = await registerStudent(playwright);
    try {
      const response = await submitQuizAnswer(outsider.api, courseId, chapterId, quizId, quiz.answer);
      expect(response.status()).toBe(403);
    } finally {
      await outsider.api.dispose();
    }
  });
});
