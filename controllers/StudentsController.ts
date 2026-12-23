import { BaseController } from './BaseController';

/** /api/courses/:id/students: the admin manages who has access to a course */
export class StudentsController extends BaseController {
  /** Admin gives a registered user access to the course. */
  add(courseId: string, email: string) {
    return this.post(`/api/courses/${courseId}/students`, { data: { email } });
  }

  /** Admin revokes access. The student keeps progress and can enroll again. */
  revoke(courseId: string, email: string) {
    return this.delete(`/api/courses/${courseId}/students`, { data: { email } });
  }
}
