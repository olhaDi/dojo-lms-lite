import { BaseController } from './BaseController';

export type FileData = { name: string; mimeType: string; content: string };

/** /api/courses/:id/attachments: course files */
export class AttachmentsController extends BaseController {
  /** Admin only. Uploads one file as multipart, field "file". 201 and {id} */
  upload(courseId: string, file: FileData) {
    return this.postFile(`/api/courses/${courseId}/attachments`, {
      name: file.name,
      mimeType: file.mimeType,
      buffer: Buffer.from(file.content),
    });
  }

  /** Downloads a course file. Needs enrollment or the admin role. */
  download(courseId: string, fileId: string) {
    return this.get(`/api/courses/${courseId}/attachments/${fileId}`);
  }
}
