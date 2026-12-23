import { BaseController } from './BaseController';

export type ChapterData = { title: string; notes?: string; published?: boolean };

/** /api/courses/:id/chapters */
export class ChaptersController extends BaseController {
  /** Admin only. Send every field you want to keep. 201 and {id} */
  create(courseId: string, chapter: ChapterData) {
    return this.post(`/api/courses/${courseId}/chapters`, { data: chapter });
  }

  /** Chapter content (notes, exercises, read). Needs enrollment or the admin role. */
  getOne(courseId: string, chapterId: string) {
    return this.get(`/api/courses/${courseId}/chapters/${chapterId}`);
  }

  /** Marks the chapter as read: {done: true} */
  markRead(courseId: string, chapterId: string) {
    return this.post(`/api/courses/${courseId}/chapters/${chapterId}/progress`, { data: { done: true } });
  }
}
