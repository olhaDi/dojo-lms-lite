# Example: page class (`pages/CoursePage.ts`)

```typescript
import { type Page } from '@playwright/test';
import { Header } from './components/Header';
import { CourseLocators } from './CourseLocators';

/** Public page of one published course: /courses/[courseId]. Drafts give 404. */
export class CoursePage extends CourseLocators {
  // Composition: shared parts are separate classes
  readonly header: Header;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
  }

  async goto(courseId: string) {
    await this.page.goto(`/courses/${courseId}`);
  }

  /** Clicks "Записатися на курс". The page then refreshes and shows "Перейти до навчання". */
  async enroll() {
    await this.enrollButton.click();
  }

  /**
   * Enrolls and returns what the browser got for POST /api/courses/:id/enroll.
   * The test asserts on the returned data; the page object itself never calls expect().
   */
  async enrollAndCaptureResponse(): Promise<{ method: string; status: number; body: unknown }> {
    // Start waiting before the click, so the response is not missed
    const responsePromise = this.page.waitForResponse((response) =>
      /\/api\/courses\/[^/]+\/enroll$/.test(response.url()),
    );
    await this.enroll();
    const response = await responsePromise;
    return { method: response.request().method(), status: response.status(), body: await response.json() };
  }
}
```

The fixture for it, in `tests/fixtures/fixtures.ts`:

```typescript
type MyFixture = {
  // ...
  coursePage: CoursePage;
};

// inside base.extend<MyFixture, MyWorkerFixture>({ ... })
coursePage: async ({ page }, use) => {
  await use(new CoursePage(page));
},
```

How a test uses it: no `page`, `expect` only in the test, a step per plan step, an ID and tags.

```typescript
test(
  'ACCESS-004 Student enrolls on the course page',
  { tag: ['@access', '@smoke', '@student'] },
  async ({ student, browserSession, coursePage }) => {
    await test.step('1. Open the course page as a new student', async () => {
      await browserSession.useSessionOf(student.api);
      await coursePage.goto(courseId);
    });

    await test.step('2. Click "Записатися на курс"', async () => {
      const exchange = await coursePage.enrollAndCaptureResponse();
      expect(exchange.status).toBe(200);
      await expect(coursePage.startLearningLink).toBeVisible();
    });
  },
);
```
