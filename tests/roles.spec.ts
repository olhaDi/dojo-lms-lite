import { test, expect } from '@playwright/test';
import { signInViaApi, createCourse } from './helpers/api-helper';

test("Login as student doesn't allow to make admin changes", async ({
  request,
}) => {
  await signInViaApi(request, 'student@dojo.test', 'Student-demo-2026!');

  const errorCode = await createCourse(
    request,
    'Test Course',
    'Test Description',
  );
  console.log('Error code:', errorCode.status());
  await expect(errorCode.status()).toBe(403);
});
