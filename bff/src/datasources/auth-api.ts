import { BaseApi } from './base-api.js';
import type { BackendLoginResponse, BackendUser } from './backend-types.js';

export class AuthApi extends BaseApi {
  login(email: string, password: string): Promise<BackendLoginResponse> {
    return this.post<BackendLoginResponse>('/auth/login', { body: { email, password } });
  }

  async logout(): Promise<void> {
    await this.post('/auth/logout');
  }

  me(): Promise<BackendUser> {
    return this.get<BackendUser>('/auth/me');
  }
}
