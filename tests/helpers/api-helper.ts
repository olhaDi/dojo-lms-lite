import { APIRequestContext } from '@playwright/test';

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
  return signInViaApi(
    apiRequestContext,
    process.env.ADMIN_EMAIL?.toString() ?? 'admin@dojo.test',
    process.env.ADMIN_PASSWORD?.toString() ?? 'Admin-demo-2026!',
  );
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
