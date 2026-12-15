import { BaseApi } from './base-api.js';
import type { BackendProduct } from './backend-types.js';

export class ProductApi extends BaseApi {
  list(): Promise<BackendProduct[]> {
    return this.get<BackendProduct[]>('/products');
  }
}
