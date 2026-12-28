import { BaseController } from './BaseController';

export type Credentials = { email: string; password: string };
export type SignUpData = Credentials & { name: string };

/** Body of a successful sign-up or sign-in: the user the session belongs to */
export type AuthResponse = { user: { id: string; email: string; name: string; role: 'STUDENT' | 'ADMIN' } };

/** /api/auth: sign-up and sign-in. The session cookie stays in this client's context. */
export class AuthController extends BaseController {
  /** 201 and a session: sign-up also signs the user in */
  signUp(user: SignUpData) {
    return this.post('/api/auth/sign-up', { data: user });
  }

  /** 200 and the dojo_session cookie. The app allows 20 sign-ins per 15 minutes per email. */
  signIn({ email, password }: Credentials) {
    return this.post('/api/auth/sign-in', { data: { email, password } });
  }
}
