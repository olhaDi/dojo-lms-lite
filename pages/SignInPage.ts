import { type Page } from '@playwright/test';
import { Header } from './components/Header';
import { SignInLocators } from './SignInLocators';

/** Sign-in form: /sign-in. On success the app redirects to /dashboard. */
export class SignInPage extends SignInLocators {
  readonly header: Header;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
  }

  async goto() {
    await this.page.goto('/sign-in');
  }

  async signIn(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }

  /** Signs in as a demo user. Email and password come from .env (ADMIN_* / STUDENT_*). */
  async signInAs(role: 'admin' | 'student') {
    const prefix = role.toUpperCase();
    const email = process.env[`${prefix}_EMAIL`];
    const password = process.env[`${prefix}_PASSWORD`];
    if (!email || !password) {
      throw new Error(`${prefix}_EMAIL or ${prefix}_PASSWORD is not set in .env`);
    }
    await this.signIn(email, password);
  }
}
