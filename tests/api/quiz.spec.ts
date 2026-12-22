import { test, expect } from '@fixtures/course-fixtures';
import { updateQuiz, submitQuizAnswer } from '@helpers/api-helper';
import { playerQuiz } from '@helpers/quiz-helper';
import { quiz, invalidAnswers } from '@data/quiz';

/**
 * Quiz through the HTTP API (test plan item 7): grading on the server, the correct answer is
 * never sent to the student, the best result is kept, invalid answers are rejected,
 * editing the quiz resets results.
 */

test.describe('Quiz API', () => {
  test(
    'QUIZ-009 quiz API does not send the correct answer to the student and grades on the server',
    { tag: ['@quiz', '@regression', '@student'] },
    async ({ quizCourse, student }) => {
      const { courseId, chapterId, quizId } = quizCourse;

      await test.step('1. the player data has the options but no answer', async () => {
        const exercise = await playerQuiz(student, quizCourse);
        expect(exercise.title).toBe(quiz.title);
        expect(JSON.parse(exercise.options)).toEqual(quiz.options);
        expect(exercise).not.toHaveProperty('answer');
      });

      await test.step('2. a wrong index → passed: false', async () => {
        const wrong = await submitQuizAnswer(student.api, courseId, chapterId, quizId, 1);
        expect(wrong.status()).toBe(200);
        expect(await wrong.json()).toEqual({ passed: false });
      });

      await test.step('3. the correct index → passed: true', async () => {
        const correct = await submitQuizAnswer(student.api, courseId, chapterId, quizId, quiz.answer);
        expect(correct.status()).toBe(200);
        expect(await correct.json()).toEqual({ passed: true });
      });
    },
  );

  test(
    'QUIZ-010 quiz API saves the last answer and keeps the best result',
    { tag: ['@quiz', '@regression', '@student'] },
    async ({ quizCourse, student }) => {
      const { courseId, chapterId, quizId } = quizCourse;

      await test.step('1. wrong answer: not passed, answer saved', async () => {
        await submitQuizAnswer(student.api, courseId, chapterId, quizId, 0);
        expect(await playerQuiz(student, quizCourse)).toMatchObject({ passed: 0, saved_answer: '0' });
      });

      await test.step('2. correct answer: passed', async () => {
        await submitQuizAnswer(student.api, courseId, chapterId, quizId, quiz.answer);
        expect(await playerQuiz(student, quizCourse)).toMatchObject({ passed: 1, saved_answer: '2' });
      });

      await test.step('3. wrong answer again: still passed, the new answer is saved', async () => {
        await submitQuizAnswer(student.api, courseId, chapterId, quizId, 3);
        expect(await playerQuiz(student, quizCourse)).toMatchObject({ passed: 1, saved_answer: '3' });
      });
    },
  );

  // Data-driven: one test per invalid answer
  for (const { id, name, answer } of invalidAnswers) {
    test(
      `${id} quiz API rejects an invalid answer: ${name}`,
      { tag: ['@quiz', '@regression', '@student'] },
      async ({ quizCourse, student }) => {
        const { courseId, chapterId, quizId } = quizCourse;

        await test.step(`1. send ${JSON.stringify(answer)} → 400 "Оберіть відповідь"`, async () => {
          const response = await submitQuizAnswer(student.api, courseId, chapterId, quizId, answer);
          expect(response.status()).toBe(400);
          expect((await response.json()).error).toBe('Оберіть відповідь');
        });

        await test.step('2. the rejected answer is not saved as an attempt', async () => {
          expect(await playerQuiz(student, quizCourse)).toMatchObject({ passed: 0, saved_answer: '' });
        });
      },
    );
  }

  test(
    'QUIZ-016 editing the quiz resets the saved result',
    { tag: ['@quiz', '@regression', '@student', '@admin'] },
    async ({ quizCourse, student, adminApi }) => {
      const { courseId, chapterId, quizId } = quizCourse;

      await test.step('1. the student passes the quiz', async () => {
        await submitQuizAnswer(student.api, courseId, chapterId, quizId, quiz.answer);
        expect((await playerQuiz(student, quizCourse)).passed).toBe(1);
      });

      await test.step('2. admin saves the quiz with a new question', async () => {
        const updated = await updateQuiz(adminApi, courseId, chapterId, quizId, {
          ...quiz,
          prompt: 'Яке ключове слово оголошує незмінну змінну?',
        });
        expect(updated.status()).toBe(200);
      });

      await test.step('3. the student\'s result is reset', async () => {
        expect(await playerQuiz(student, quizCourse)).toMatchObject({ passed: 0, saved_answer: '' });
      });
    },
  );

  test(
    'QUIZ-017 student without enrollment cannot answer the quiz',
    { tag: ['@quiz', '@regression', '@student'] },
    async ({ quizCourse, otherStudent }) => {
      const { courseId, chapterId, quizId } = quizCourse;

      await test.step('1. a student who is not enrolled sends the correct answer → 403', async () => {
        const response = await submitQuizAnswer(otherStudent.api, courseId, chapterId, quizId, quiz.answer);
        expect(response.status()).toBe(403);
      });
    },
  );
});
