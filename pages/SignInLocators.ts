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
    const main = page.locator('main');
    this.heading = main.getByRole('heading', { name: 'Увійти до навчання' });
    this.emailInput = main.getByRole('textbox', { name: 'Email', exact: true });
    this.passwordInput = main.getByLabel('Пароль', { exact: true });
    this.submitButton = main.getByRole('button', { name: 'Увійти', exact: true });
    this.errorMessage = main.getByRole('alert');
    this.createAccountLink = main.getByRole('link', { name: 'Створити обліковий запис' });
  }
}
