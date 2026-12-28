import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** Locators for the sign-in form: /sign-in */
export class SignInLocators extends BasePage {
  readonly heading: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  /** Error from the server, e.g. "Неправильний email або пароль" */
  readonly errorMessage: Locator;
  readonly createAccountLink: Locator;

  constructor(page: Page) {
    super(page);

    // Scoped to <main>: the header also has an "Увійти" link, and Next.js
    // adds its own hidden role="alert" element outside <main>.
    this.heading = this.main.getByRole('heading', { name: 'Увійти до навчання' });
    this.emailInput = this.main.getByRole('textbox', { name: 'Email', exact: true });
    this.passwordInput = this.main.getByLabel('Пароль', { exact: true });
    this.submitButton = this.main.getByRole('button', { name: 'Увійти', exact: true });
    this.errorMessage = this.main.getByRole('alert');
    this.createAccountLink = this.main.getByRole('link', { name: 'Створити обліковий запис' });
  }
}
