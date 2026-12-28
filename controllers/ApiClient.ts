import { type APIRequestContext } from '@playwright/test';
import { AuthController } from './AuthController';
import { CoursesController } from './CoursesController';
import { StudentsController } from './StudentsController';
import { ChaptersController } from './ChaptersController';
import { AttachmentsController } from './AttachmentsController';
import { ExercisesController } from './ExercisesController';
import { UsersController } from './UsersController';

/**
 * All API controllers of one user. Every controller shares the same request
 * context, so every request is sent with that user's session cookie:
 * adminApi.courses.create(...), student.api.courses.enroll(...).
 * Tests get ready clients from fixtures and never create them.
 */
export class ApiClient {
  readonly auth: AuthController;
  readonly courses: CoursesController;
  readonly students: StudentsController;
  readonly chapters: ChaptersController;
  readonly attachments: AttachmentsController;
  readonly exercises: ExercisesController;
  readonly users: UsersController;

  /** The request context with this user's cookies: browserSession.useSessionOf() copies them */
  constructor(readonly request: APIRequestContext) {
    this.auth = new AuthController(request);
    this.courses = new CoursesController(request);
    this.students = new StudentsController(request);
    this.chapters = new ChaptersController(request);
    this.attachments = new AttachmentsController(request);
    this.exercises = new ExercisesController(request);
    this.users = new UsersController(request);
  }

  dispose() {
    return this.request.dispose();
  }
}
