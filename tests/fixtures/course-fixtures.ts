import { test as base, expect } from './fixtures';
import { requireStatus } from '@controllers/require-status';
import { generateChapter, generateCourse, generateFile } from '@data/data-generator';
import { type CourseData } from '@controllers/CoursesController';
import { quiz } from '@data/quiz';

/** A published course with random data, as the admin entered it */
export type PublishedCourse = CourseData & { id: string };

/** IDs of the course, chapter and quiz created by the quizCourse fixture */
export type QuizCourse = { courseId: string; chapterId: string; quizId: string };

/** The quiz as the student's player API returns it */
export type PlayerQuiz = {
  id: string;
  title: string;
  /** The options as a JSON string */
  options: string;
  /** 1 once the student has answered correctly; the best result is kept */
  passed: 0 | 1;
  /** The student's last answer, '' when there is none */
  saved_answer: string;
};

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
  /** Reads the quizCourse quiz through the player API as the `student` fixture sees it */
  playerQuiz: () => Promise<PlayerQuiz>;
}>({
  publishedCourse: async ({ adminApi }, use) => {
    const data = generateCourse();
    const response = await requireStatus(await adminApi.courses.create(data), 201);
    const { id } = (await response.json()) as { id: string };

    await use({ ...data, id });

    await adminApi.courses.remove(id);
  },

  draftCourseId: async ({ adminApi }, use) => {
    const response = await requireStatus(
      await adminApi.courses.create(generateCourse({ published: false })),
      201,
    );
    const { id } = (await response.json()) as { id: string };
    await use(id);
    await adminApi.courses.remove(id);
  },

  otherCourseId: async ({ adminApi }, use) => {
    const response = await requireStatus(
      await adminApi.courses.create(generateCourse()),
      201,
    );
    const { id } = (await response.json()) as { id: string };
    await use(id);
    await adminApi.courses.remove(id);
  },

  accessCourse: async ({ adminApi }, use) => {
    const course = generateCourse({ category: 'access' });
    const courseResponse = await requireStatus(await adminApi.courses.create(course), 201);
    const id = (await courseResponse.json()).id;

    const chapter = generateChapter();
    const chapterResponse = await requireStatus(await adminApi.chapters.create(id, chapter), 201);
    const chapterId = (await chapterResponse.json()).id;

    const file = generateFile();
    const fileResponse = await requireStatus(await adminApi.attachments.upload(id, file), 201);
    const fileId = (await fileResponse.json()).id;

    await use({
      id,
      title: course.title,
      chapterId,
      chapterTitle: chapter.title,
      notes: chapter.notes,
      fileId,
      fileName: file.name,
      fileContent: file.content,
    });

    // Deleting the course also deletes its chapters, files and enrollments
    await adminApi.courses.remove(id);
  },

  quizCourse: async ({ adminApi, student }, use) => {
    const course = await requireStatus(await adminApi.courses.create(generateCourse({ category: 'quiz' })), 201);
    const courseId: string = (await course.json()).id;

    const chapter = await requireStatus(await adminApi.chapters.create(courseId, generateChapter()), 201);
    const chapterId: string = (await chapter.json()).id;

    const exercise = await adminApi.exercises.createQuiz(courseId, chapterId, quiz);
    await requireStatus(exercise, 201);
    const quizId: string = (await exercise.json()).id;

    // `student` is the same new student the test gets
    await requireStatus(await student.api.courses.enroll(courseId), 200);

    await use({ courseId, chapterId, quizId });

    await adminApi.courses.remove(courseId);
  },

  playerQuiz: async ({ student, quizCourse }, use) => {
    const { courseId, chapterId, quizId } = quizCourse;
    await use(async () => {
      const response = await requireStatus(await student.api.chapters.getOne(courseId, chapterId), 200);
      const { exercises } = (await response.json()) as { exercises: PlayerQuiz[] };
      return exercises.find((exercise) => exercise.id === quizId)!;
    });
  },
});

export { test, expect };
