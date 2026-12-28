import { BaseController } from './BaseController';

/** /api/users */
export class UsersController extends BaseController {
  /**
   * Admin only. Deletes a user with their sessions, enrollments and progress.
   * 409 for the admin's own account, 404 for an unknown id.
   */
  remove(userId: string) {
    return this.delete(`/api/users/${userId}`);
  }
}
