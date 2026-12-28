import { type Page } from '@playwright/test';
import { type SignUpData } from '@controllers/AuthController';
import { Header } from './components/Header';
import { SignUpLocators } from './SignUpLocators';

/** Sign-up form: /sign-up. On success the app signs the user in and opens /dashboard. */
export class SignUpPage extends SignUpLocators {
  readonly header: Header;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
  }

  async goto() {
    await this.page.goto('/sign-up');
  }

  /** Fills the form and clicks "Зареєструватися". */
  async signUp(user: SignUpData) {
    await this.nameInput.fill(user.name);
    await this.emailInput.fill(user.email);
    await this.passwordInput.fill(user.password);
    await this.submitButton.click();
  }
}
