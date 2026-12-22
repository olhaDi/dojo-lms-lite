import { test as base, expect } from './fixtures';
import {
  createChapter,
  createCourse,
  createQuiz,
  deleteCourse,
  enrollViaApi,
  requireStatus,
  uploadAttachment,
} from '@helpers/api-helper';
import { type QuizCourse } from '@helpers/quiz-helper';
import { getRandomString } from '@helpers/utils';
import { quiz } from '@data/quiz';

/** Course for access tests: one published chapter with private notes, one file */
export type AccessCourse = {
  id: string;
  title: string;
  chapterId: string;
  chapterTitle: string;
  notes: string;
  fileId: string;
  fileName: string;
  fileContent: string;
};

/**
 * Courses created through the API for one test and deleted after it.
 * Shared by tests/ui and tests/api, so both folders test the same setup.
 */
const test = base.extend<{
  accessCourse: AccessCourse;
  /** A published course with one chapter and the quiz; the `student` fixture is enrolled */
  quizCourse: QuizCourse;
}>({
  accessCourse: async ({ adminApi }, use) => {
    const title = `Доступ ${getRandomString(8)}`;
    const courseResponse = await createCourse(adminApi, title, 'Курс для перевірки доступу', 'access', true);
    await requireStatus(courseResponse, 201);
    const id = (await courseResponse.json()).id;

    const chapterTitle = `Розділ ${getRandomString(6)}`;
    const notes = `Закритий конспект ${getRandomString(12)}`;
    const chapterResponse = await createChapter(adminApi, id, {
      title: chapterTitle,
      notes,
      published: true,
    });
    await requireStatus(chapterResponse, 201);
    const chapterId = (await chapterResponse.json()).id;

    const fileName = `notes-${getRandomString(6)}.txt`;
    const fileContent = `Матеріал курсу ${getRandomString(12)}`;
    const fileResponse = await uploadAttachment(adminApi, id, {
      name: fileName,
      mimeType: 'text/plain',
      content: fileContent,
    });
    await requireStatus(fileResponse, 201);
    const fileId = (await fileResponse.json()).id;

    await use({ id, title, chapterId, chapterTitle, notes, fileId, fileName, fileContent });

    // Deleting the course also deletes its chapters, files and enrollments
    await deleteCourse(adminApi, id);
  },

  quizCourse: async ({ adminApi, student }, use) => {
    const course = await createCourse(adminApi, `Quiz ${getRandomString(8)}`, 'Курс з вправою', 'quiz', true);
    await requireStatus(course, 201);
    const courseId: string = (await course.json()).id;

    const chapter = await createChapter(adminApi, courseId, {
      title: 'Змінні',
      notes: 'Конспект про змінні',
      published: true,
    });
    await requireStatus(chapter, 201);
    const chapterId: string = (await chapter.json()).id;

    const exercise = await createQuiz(adminApi, courseId, chapterId, quiz);
    await requireStatus(exercise, 201);
    const quizId: string = (await exercise.json()).id;

    // `student` is the same new student the test gets
    await requireStatus(await enrollViaApi(student.api, courseId), 200);

    await use({ courseId, chapterId, quizId });

    await deleteCourse(adminApi, courseId);
  },
});

export { test, expect };
