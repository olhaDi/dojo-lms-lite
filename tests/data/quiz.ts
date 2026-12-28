import { type QuizExercise } from '@controllers/ExercisesController';

/** The quiz every quiz test works with: created by the quizCourse fixture */
export const quiz: QuizExercise = {
  title: 'Константа в JavaScript',
  prompt: 'Яке ключове слово оголошує **константу**?',
  options: ['var', 'let', 'const', 'function'],
  answer: 2,
};

/** Option texts for a correct and a wrong answer */
export const CORRECT = 'const';
export const WRONG = 'let';

/** The prompt as the player shows it: Markdown rendered, so without ** */
export const PROMPT_TEXT = 'Яке ключове слово оголошує константу?';

/** A new prompt for the test that edits the quiz */
export const EDITED_PROMPT = 'Яке ключове слово оголошує незмінну змінну?';

/** What the player shows after checking an answer */
export const WRONG_MESSAGE = 'Відповідь неправильна. Спробуйте ще раз.';
export const CORRECT_MESSAGE = '✓ Правильно!';

/** The server's error for an invalid answer (400) */
export const INVALID_ANSWER_ERROR = 'Оберіть відповідь';

/** Error text the mocked server answers with, to check the player shows it */
export const MOCKED_SERVER_ERROR = 'Сервер тимчасово недоступний';

/** Data-driven: answers the server must reject */
export const invalidAnswers = [
  { id: 'QUIZ-011', name: 'index out of range', answer: 4 },
  { id: 'QUIZ-012', name: 'negative index', answer: -1 },
  { id: 'QUIZ-013', name: 'not a whole number', answer: 1.5 },
  { id: 'QUIZ-014', name: 'index as a string', answer: '2' },
  { id: 'QUIZ-015', name: 'no answer', answer: null },
];
