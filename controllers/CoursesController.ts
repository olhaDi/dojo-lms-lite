import { BaseController } from './BaseController';

export type CourseData = {
  title: string;
  description: string;
  category: string;
  published: boolean;
};

/** /api/courses and /api/admin/courses */
export class CoursesController extends BaseController {
  /** Admin only. 201 and {id} */
  create(course: CourseData) {
    return this.post('/api/courses', { data: course });
  }

  /** Admin only. Also deletes the course's chapters, files and enrollments. */
  remove(courseId: string) {
    return this.delete(`/api/courses/${courseId}`);
  }

  /** Student enrolls themselves. The course must be published (a draft gives 404). */
  enroll(courseId: string) {
    return this.post(`/api/courses/${courseId}/enroll`);
  }

  /** Admin list of courses. 401 without a session, 403 for a student. */
  adminList() {
    return this.get('/api/admin/courses');
  }
}
