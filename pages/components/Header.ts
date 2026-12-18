import { HeaderLocators } from './HeaderLocators';

/** Actions in the top navigation bar. Locators live in HeaderLocators. */
export class Header extends HeaderLocators {
  async goToSignIn() {
    await this.signInLink.click();
  }

  /** Clicks "Зареєструватися" (visible to guests only) and opens /sign-up. */
  async goToSignUp() {
    await this.signUpLink.click();
  }

  async signOut() {
    await this.signOutButton.click();
  }
}
