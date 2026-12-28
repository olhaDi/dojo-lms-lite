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
}
