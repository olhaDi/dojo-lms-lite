import { readFile } from 'node:fs/promises';
import { type APIRequestContext, type Cookie, type Page } from '@playwright/test';
import { signInViaApi } from './api-helper';
import { BASE_URL } from './session';

const SESSION_COOKIE = 'dojo_session';

/**
 * The browser's session: the dojo_session cookie in the browser context.
 * Lets tests sign the browser in without the sign-in form, and inspect
 * or change the cookie, without touching `page` in the test.
 */
export class BrowserSession {
  private readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /** API client that shares cookies with the browser */
  get request(): APIRequestContext {
    return this.page.request;
  }

  /** Signs in through the API; the cookie goes straight into the browser. */
  signInViaApi(email: string, password: string) {
    return signInViaApi(this.page.request, email, password);
  }

  /**
   * Signs the browser in with the session of an API client (no new sign-in:
   * the app allows only 20 sign-ins per 15 minutes per email).
   */
  async useSessionOf(api: APIRequestContext) {
    const { cookies } = await api.storageState();
    await this.replaceCookies(cookies);
  }

  /** Signs the browser in with a session saved by auth.setup.ts. */
  async useSavedSession(file: string) {
    const { cookies } = JSON.parse(await readFile(file, 'utf-8')) as { cookies: Cookie[] };
    await this.replaceCookies(cookies);
  }

  /** Removes all cookies: the user becomes a guest. */
  async clear() {
    await this.page.context().clearCookies();
  }

  /** The dojo_session cookie, or undefined when there is none. */
  async sessionCookie(): Promise<Cookie | undefined> {
    const cookies = await this.page.context().cookies();
    return cookies.find((cookie) => cookie.name === SESSION_COOKIE);
  }

  /** Puts a dojo_session cookie with the given token into the browser. */
  async setSessionToken(token: string) {
    await this.page.context().addCookies([{ name: SESSION_COOKIE, value: token, url: BASE_URL }]);
  }

  /** Puts a cookie saved earlier back into the browser. */
  async restoreCookie(cookie: Cookie) {
    await this.page.context().addCookies([cookie]);
  }

  /** What page scripts can read from document.cookie (httpOnly cookies are hidden). */
  async cookiesVisibleToScripts(): Promise<string> {
    return this.page.evaluate(() => document.cookie);
  }

  private async replaceCookies(cookies: Cookie[]) {
    await this.page.context().clearCookies();
    await this.page.context().addCookies(cookies);
  }
}
