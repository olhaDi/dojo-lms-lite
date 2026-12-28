/**
 * Texts the app shows, as tests expect them. When the app changes a text,
 * fix it here, not in every test. Quiz texts are in ./quiz.ts.
 */
export const MESSAGES = {
  signIn: {
    wrongCredentials: 'Неправильний email або пароль',
  },
  signUp: {
    emailTaken: 'Цей email уже зареєстровано',
  },
  /** Shown under a form after a successful save */
  saved: 'Збережено',
  students: {
    /** Heading of the "Учасники" panel on the admin course page */
    heading: (count: number) => `Учасники (${count})`,
    unknownEmail: 'Користувача з таким email не знайдено',
    /** confirm() before revoking access; the app stores emails in lower case */
    revokeConfirm: (email: string) => `Відкликати доступ для ${email.toLowerCase()}?`,
  },
  /** confirm() before deleting a course */
  deleteCourseConfirm: 'Видалити курс і всі його дані?',
  courseStatus: {
    published: 'Опубліковано',
    draft: 'Чернетка',
  },
} as const;
