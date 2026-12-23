import { BaseController } from './BaseController';

export type QuizExercise = {
  title: string;
  prompt: string;
  options: string[];
  /** Index of the correct option, from 0 */
  answer: number;
};

/** /api/courses/:id/chapters/:id/exercises */
export class ExercisesController extends BaseController {
  /** Admin only. Adds a QUIZ exercise to a chapter. 201 and {id} */
  createQuiz(courseId: string, chapterId: string, quiz: QuizExercise) {
    return this.post(this.url(courseId, chapterId), { data: { kind: 'QUIZ', ...quiz } });
  }

  /** Admin only. Saves the full quiz form; this resets all students' results for it. */
  updateQuiz(courseId: string, chapterId: string, exerciseId: string, quiz: QuizExercise) {
    return this.patch(`${this.url(courseId, chapterId)}/${exerciseId}`, { data: { kind: 'QUIZ', ...quiz } });
  }

  /** Sends a quiz answer: {answer: <option index>}. The server answers {passed}. */
  submitAnswer(courseId: string, chapterId: string, exerciseId: string, answer: unknown) {
    return this.post(`${this.url(courseId, chapterId)}/${exerciseId}/attempt`, { data: { answer } });
  }

  private url(courseId: string, chapterId: string) {
    return `/api/courses/${courseId}/chapters/${chapterId}/exercises`;
  }
}
