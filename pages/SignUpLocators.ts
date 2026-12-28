import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** Locators for the sign-up form: /sign-up */
export class SignUpLocators extends BasePage {
  readonly heading: Locator;
  readonly nameInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  /** Error from the server, e.g. "Цей email уже зареєстровано" */
  readonly errorMessage: Locator;
  readonly signInLink: Locator;

  constructor(page: Page) {
    super(page);

    this.heading = this.main.getByRole('heading', { name: 'Створити обліковий запис', level: 1 });
    // The label uses the typographic apostrophe: Ім’я
    this.nameInput = this.main.getByRole('textbox', { name: 'Ім’я' });
    this.emailInput = this.main.getByRole('textbox', { name: 'Email', exact: true });
    this.passwordInput = this.main.getByLabel('Пароль', { exact: true });
    // Scoped to main: the header has a "Зареєструватися" link too
    this.submitButton = this.main.getByRole('button', { name: 'Зареєструватися', exact: true });
    this.errorMessage = this.main.getByRole('alert');
    this.signInLink = this.main.getByRole('link', { name: 'Уже маєте обліковий запис? Увійти' });
  }
}
