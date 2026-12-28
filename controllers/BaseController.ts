import { type APIRequestContext } from '@playwright/test';
import { BASE_URL } from '@config/env';

/** The app checks the Origin header on requests that change data (POST, PATCH, DELETE). */
const ORIGIN = BASE_URL;

type Body = { data?: unknown };

/**
 * Base class of all API controllers: one controller per API resource, like one
 * page object per page. Keeps the request context and adds what every request
 * needs, so the controllers only say which URL and which body.
 * Controllers return the raw APIResponse and never call expect(): tests check it.
 */
export abstract class BaseController {
  constructor(protected readonly request: APIRequestContext) {}

  protected get(url: string) {
    return this.request.get(url);
  }

  protected post(url: string, { data }: Body = {}) {
    return this.request.post(url, { data, headers: { origin: ORIGIN } });
  }

  protected patch(url: string, { data }: Body = {}) {
    return this.request.patch(url, { data, headers: { origin: ORIGIN } });
  }

  protected delete(url: string, { data }: Body = {}) {
    return this.request.delete(url, { data, headers: { origin: ORIGIN } });
  }

  /** POST with one file as a multipart body, field "file" */
  protected postFile(url: string, file: { name: string; mimeType: string; buffer: Buffer }) {
    return this.request.post(url, { multipart: { file }, headers: { origin: ORIGIN } });
  }
}
