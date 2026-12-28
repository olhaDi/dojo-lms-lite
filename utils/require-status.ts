import { type APIResponse } from '@playwright/test';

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
