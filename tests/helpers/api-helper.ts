import { APIRequestContext, type APIResponse } from '@playwright/test';
import { USERS } from '@data/users';

/** The app checks the Origin header on POST requests. */
const ORIGIN = process.env.BASE_URL ?? 'http://localhost:3000';

export function createUser(
  apiRequestContext: APIRequestContext,
  email: string,
  name: string,
  password: string,
) {
  return apiRequestContext.post('/api/auth/sign-up', {
    data: {
      email,
      name,
      password,
    },
    headers: {
      origin: ORIGIN,
    },
  });
}

/**
 * Signs in through the API. The server answers with the dojo_session cookie,
 * which stays in the context that sent the request: pass page.request to sign
 * in the browser too.
 */
export function signInViaApi(
  apiRequestContext: APIRequestContext,
  email: string,
  password: string,
) {
  return apiRequestContext.post('/api/auth/sign-in', {
    data: {
      email,
      password,
    },
    headers: {
      origin: ORIGIN,
    },
  });
}

export function signInViaApiAsAdmin(apiRequestContext: APIRequestContext) {
  return signInViaApi(apiRequestContext, USERS.admin.email, USERS.admin.password);
}

export function createCourse(
  apiRequestContext: APIRequestContext,
  title: string,
  description: string,
  category: string,
  published: boolean,
) {
  return apiRequestContext.post('/api/courses', {
    data: {
      category,
      description,
      published,
      title,
    },
    headers: {
      origin: ORIGIN,
    },
  });
}

export function deleteCourse(
  apiRequestContext: APIRequestContext,
  courseId: string,
) {
  return apiRequestContext.delete(`/api/courses/${courseId}`, {
    headers: { origin: ORIGIN },
  });
}

/** Admin only. PATCH-like full form: send every field you want to keep. */
export function createChapter(
  apiRequestContext: APIRequestContext,
  courseId: string,
  chapter: { title: string; notes?: string; published?: boolean },
) {
  return apiRequestContext.post(`/api/courses/${courseId}/chapters`, {
    data: chapter,
    headers: { origin: ORIGIN },
  });
}

/** Admin only. Uploads one file as multipart, field "file". */
export function uploadAttachment(
  apiRequestContext: APIRequestContext,
  courseId: string,
  file: { name: string; mimeType: string; content: string },
) {
  return apiRequestContext.post(`/api/courses/${courseId}/attachments`, {
    multipart: {
      file: {
        name: file.name,
        mimeType: file.mimeType,
        buffer: Buffer.from(file.content),
      },
    },
    headers: { origin: ORIGIN },
  });
}

/** Student enrolls themselves. The course must be published. */
export function enrollViaApi(
  apiRequestContext: APIRequestContext,
  courseId: string,
) {
  return apiRequestContext.post(`/api/courses/${courseId}/enroll`, {
    headers: { origin: ORIGIN },
  });
}

/** Admin gives a registered user access to the course. */
export function grantAccess(
  apiRequestContext: APIRequestContext,
  courseId: string,
  email: string,
) {
  return apiRequestContext.post(`/api/courses/${courseId}/students`, {
    data: { email },
    headers: { origin: ORIGIN },
  });
}

/** Admin revokes access. The student keeps progress and can enroll again. */
export function revokeAccess(
  apiRequestContext: APIRequestContext,
  courseId: string,
  email: string,
) {
  return apiRequestContext.delete(`/api/courses/${courseId}/students`, {
    data: { email },
    headers: { origin: ORIGIN },
  });
}

/** Chapter content (notes, exercises). Needs enrollment or admin role. */
export function getChapter(
  apiRequestContext: APIRequestContext,
  courseId: string,
  chapterId: string,
) {
  return apiRequestContext.get(
    `/api/courses/${courseId}/chapters/${chapterId}`,
  );
}

/** Marks a chapter as read: {done: true}. */
export function markChapterRead(
  apiRequestContext: APIRequestContext,
  courseId: string,
  chapterId: string,
) {
  return apiRequestContext.post(
    `/api/courses/${courseId}/chapters/${chapterId}/progress`,
    {
      data: { done: true },
      headers: { origin: ORIGIN },
    },
  );
}

/** Downloads a course file. Needs enrollment or admin role. */
export function downloadAttachment(
  apiRequestContext: APIRequestContext,
  courseId: string,
  fileId: string,
) {
  return apiRequestContext.get(
    `/api/courses/${courseId}/attachments/${fileId}`,
  );
}

export type QuizExercise = {
  title: string;
  prompt: string;
  options: string[];
  /** Index of the correct option, from 0 */
  answer: number;
};

/** Admin only. Adds a QUIZ exercise to a chapter. */
export function createQuiz(
  apiRequestContext: APIRequestContext,
  courseId: string,
  chapterId: string,
  quiz: QuizExercise,
) {
  return apiRequestContext.post(
    `/api/courses/${courseId}/chapters/${chapterId}/exercises`,
    {
      data: { kind: 'QUIZ', ...quiz },
      headers: { origin: ORIGIN },
    },
  );
}

/** Admin only. Saves the full quiz form; this resets all students' results for it. */
export function updateQuiz(
  apiRequestContext: APIRequestContext,
  courseId: string,
  chapterId: string,
  exerciseId: string,
  quiz: QuizExercise,
) {
  return apiRequestContext.patch(
    `/api/courses/${courseId}/chapters/${chapterId}/exercises/${exerciseId}`,
    {
      data: { kind: 'QUIZ', ...quiz },
      headers: { origin: ORIGIN },
    },
  );
}

/** Sends a quiz answer: {answer: <option index>}. The server answers {passed}. */
export function submitQuizAnswer(
  apiRequestContext: APIRequestContext,
  courseId: string,
  chapterId: string,
  exerciseId: string,
  answer: unknown,
) {
  return apiRequestContext.post(
    `/api/courses/${courseId}/chapters/${chapterId}/exercises/${exerciseId}/attempt`,
    {
      data: { answer },
      headers: { origin: ORIGIN },
    },
  );
}

/** Admin list of courses. 401 without a session, 403 for a student. */
export function getAdminCourses(apiRequestContext: APIRequestContext) {
  return apiRequestContext.get('/api/admin/courses');
}

/**
 * For test setup (fixtures): throws when the API did not answer with the expected
 * status, so a broken setup fails fast with the server's answer in the message.
 * Fixtures use this instead of expect(): assertions belong to the tests.
 */
export async function requireStatus(response: APIResponse, expected: number) {
  if (response.status() !== expected) {
    throw new Error(
      `${response.url()} answered ${response.status()}, expected ${expected}: ${await response.text()}`,
    );
  }
  return response;
}
