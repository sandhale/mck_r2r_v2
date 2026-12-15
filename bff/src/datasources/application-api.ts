import { BaseApi } from './base-api.js';
import type {
  BackendApplication,
  BackendDetailsSubmission,
  BackendIdentityDocument,
  BackendIdentityDocumentCreate,
  BackendIdentityVerification,
  BackendRiskAssessment,
} from './backend-types.js';

const seg = (id: string): string => encodeURIComponent(id);

export class ApplicationApi extends BaseApi {
  create(productCode: string): Promise<BackendApplication> {
    return this.post<BackendApplication>('/applications', { body: { productCode } });
  }

  getApplication(applicationId: string): Promise<BackendApplication> {
    return this.get<BackendApplication>(`/applications/${seg(applicationId)}`);
  }

  submitDetails(applicationId: string, details: BackendDetailsSubmission): Promise<BackendApplication> {
    return this.put<BackendApplication>(`/applications/${seg(applicationId)}/details`, { body: details });
  }

  startIdentityVerification(applicationId: string, digitalReference: string): Promise<BackendIdentityVerification> {
    return this.post<BackendIdentityVerification>(`/applications/${seg(applicationId)}/identity-verifications`, {
      body: { digitalReference },
    });
  }

  submitIdentityDocument(
    applicationId: string,
    document: BackendIdentityDocumentCreate,
  ): Promise<BackendIdentityDocument> {
    return this.post<BackendIdentityDocument>(`/applications/${seg(applicationId)}/identity-documents`, {
      body: document,
    });
  }

  /** The outcome is retained server-side only; the BFF discards the body and never exposes it. */
  async runScreening(applicationId: string, runReference: string): Promise<BackendRiskAssessment> {
    return this.post<BackendRiskAssessment>(`/applications/${seg(applicationId)}/screenings`, {
      body: { runReference },
    });
  }
}
