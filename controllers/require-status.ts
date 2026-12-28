import { type APIResponse } from '@playwright/test';

/**
 * Helpers for test setup (fixtures). They throw when the API did not answer
 * with the expected status, so a broken setup fails fast with the server's
 * answer in the message. Fixtures use them instead of expect(): assertions
 * belong to the tests.
 *
 * Each takes a response or the promise of one, so a controller call can be
 * passed straight in: await createdId(adminApi.courses.create(data)).
 */

type ResponseOrPromise = APIResponse | Promise<APIResponse>;

export async function requireStatus(response: ResponseOrPromise, expected: number) {
  const resolved = await response;
  if (resolved.status() !== expected) {
    throw new Error(`${resolved.url()} answered ${resolved.status()}, expected ${expected}: ${await resolved.text()}`);
  }
  return resolved;
}

/** Checks the status and returns the JSON body with the given type. */
export async function requireJson<T>(response: ResponseOrPromise, expected: number): Promise<T> {
  return (await (await requireStatus(response, expected)).json()) as T;
}

/** For create requests: checks for 201 and returns the new item's id. */
export async function createdId(response: ResponseOrPromise): Promise<string> {
  return (await requireJson<{ id: string }>(response, 201)).id;
}
