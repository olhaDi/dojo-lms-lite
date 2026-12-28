import { test as base, expect } from './fixtures';
import { type CourseData } from '@controllers/CoursesController';
import { requireStatus } from '@helpers/require-status';
import { type QuizCourse } from '@helpers/quiz-helper';
import { getRandomString } from '@helpers/utils';
import { quiz } from '@data/quiz';

/** A published course with random data, as the admin entered it */
export type PublishedCourse = CourseData & { id: string };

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
  /** A published course with random title, description and category */
  publishedCourse: PublishedCourse;
  /** ID of an unpublished course (a draft) */
  draftCourseId: string;
  /** ID of a second published course, empty: for checks across two courses */
  otherCourseId: string;
  accessCourse: AccessCourse;
  /** A published course with one chapter and the quiz; the `student` fixture is enrolled */
  quizCourse: QuizCourse;
}>({
  publishedCourse: async ({ adminApi }, use) => {
    const data: CourseData = {
      title: getRandomString(8),
      description: getRandomString(10),
      category: getRandomString(6),
      published: true,
    };
    const response = await requireStatus(await adminApi.courses.create(data), 201);
    const { id } = (await response.json()) as { id: string };

    await use({ ...data, id });

    await adminApi.courses.remove(id);
  },

  draftCourseId: async ({ adminApi }, use) => {
    const response = await requireStatus(
      await adminApi.courses.create({
        title: `Чернетка ${getRandomString(8)}`,
        description: 'Неопублікований курс',
        category: 'access',
        published: false,
      }),
      201,
    );
    const { id } = (await response.json()) as { id: string };
    await use(id);
    await adminApi.courses.remove(id);
  },

  otherCourseId: async ({ adminApi }, use) => {
    const response = await requireStatus(
      await adminApi.courses.create({
        title: `Інший ${getRandomString(8)}`,
        description: 'Другий курс',
        category: 'access',
        published: true,
      }),
      201,
    );
    const { id } = (await response.json()) as { id: string };
    await use(id);
    await adminApi.courses.remove(id);
  },

  accessCourse: async ({ adminApi }, use) => {
    const title = `Доступ ${getRandomString(8)}`;
    const courseResponse = await adminApi.courses.create({
      title,
      description: 'Курс для перевірки доступу',
      category: 'access',
      published: true,
    });
    await requireStatus(courseResponse, 201);
    const id = (await courseResponse.json()).id;

    const chapterTitle = `Розділ ${getRandomString(6)}`;
    const notes = `Закритий конспект ${getRandomString(12)}`;
    const chapterResponse = await adminApi.chapters.create(id, {
      title: chapterTitle,
      notes,
      published: true,
    });
    await requireStatus(chapterResponse, 201);
    const chapterId = (await chapterResponse.json()).id;

    const fileName = `notes-${getRandomString(6)}.txt`;
    const fileContent = `Матеріал курсу ${getRandomString(12)}`;
    const fileResponse = await adminApi.attachments.upload(id, {
      name: fileName,
      mimeType: 'text/plain',
      content: fileContent,
    });
    await requireStatus(fileResponse, 201);
    const fileId = (await fileResponse.json()).id;

    await use({ id, title, chapterId, chapterTitle, notes, fileId, fileName, fileContent });

    // Deleting the course also deletes its chapters, files and enrollments
    await adminApi.courses.remove(id);
  },

  quizCourse: async ({ adminApi, student }, use) => {
    const course = await adminApi.courses.create({
      title: `Quiz ${getRandomString(8)}`,
      description: 'Курс з вправою',
      category: 'quiz',
      published: true,
    });
    await requireStatus(course, 201);
    const courseId: string = (await course.json()).id;

    const chapter = await adminApi.chapters.create(courseId, {
      title: 'Змінні',
      notes: 'Конспект про змінні',
      published: true,
    });
    await requireStatus(chapter, 201);
    const chapterId: string = (await chapter.json()).id;

    const exercise = await adminApi.exercises.createQuiz(courseId, chapterId, quiz);
    await requireStatus(exercise, 201);
    const quizId: string = (await exercise.json()).id;

    // `student` is the same new student the test gets
    await requireStatus(await student.api.courses.enroll(courseId), 200);

    await use({ courseId, chapterId, quizId });

    await adminApi.courses.remove(courseId);
  },
});

export { test, expect };
