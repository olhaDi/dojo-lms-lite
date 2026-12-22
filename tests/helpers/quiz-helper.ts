import { getChapter, requireStatus } from './api-helper';
import { type Student } from './session';

/** IDs of the course, chapter and quiz created by the quizCourse fixture */
export type QuizCourse = { courseId: string; chapterId: string; quizId: string };

/** The quiz as the student's player API returns it: passed (0/1) and saved_answer */
export async function playerQuiz(student: Student, { courseId, chapterId, quizId }: QuizCourse) {
  const response = await requireStatus(await getChapter(student.api, courseId, chapterId), 200);
  const body = await response.json();
  return body.exercises.find((exercise: { id: string }) => exercise.id === quizId);
}
