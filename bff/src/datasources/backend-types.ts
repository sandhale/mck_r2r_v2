/**
 * Hand-written backend DTOs, field for field as in LLD 3.3 (the backend's records are the source of truth;
 * openapi.json in backend/ is regenerated from them). Dates arrive as ISO strings.
 */

export type BackendProductType = 'CURRENT' | 'SAVINGS';
export type BackendLifecycleState = 'STARTED' | 'DETAILS_CAPTURED' | 'IDENTITY_PENDING' | 'SCREENING';
export type BackendVerificationResult = 'PASSED' | 'FAILED' | 'PENDING';
export type BackendDocumentType = 'PASSPORT' | 'DRIVING_LICENCE';

export interface BackendProduct {
  productCode: string;
  productType: BackendProductType;
  name: string;
  riskBand: string;
}

export interface BackendApplicationCreate {
  productCode: string;
}

export interface BackendEligibility {
  isEligible: boolean;
  assessedAt: string;
}

export interface BackendApplication {
  applicationId: string;
  productCode: string;
  lifecycleState: BackendLifecycleState;
  createdAt: string;
  updatedAt: string;
  version: number;
  /** Additive, nullable extension documented in the architecture contract; null before details are submitted. */
  eligibility?: BackendEligibility | null;
  /** Additive, nullable: latest identity outcome and document summary (TASK-7). */
  identity?: {
    verificationResult: BackendVerificationResult;
    verifiedAt: string | null;
    fallbackAvailable: boolean;
    document: { documentType: BackendDocumentType; expiryDate: string } | null;
  } | null;
}

export interface BackendAddressInput {
  line1: string;
  line2?: string | null;
  city: string;
  postcode: string;
  countryCode: string;
  fromDate: string;
  toDate?: string | null;
}

export interface BackendDeclarationInput {
  declarationType: string;
  declaredValue: string;
}

export interface BackendDetailsSubmission {
  givenName: string;
  familyName: string;
  dateOfBirth: string;
  addresses: BackendAddressInput[];
  declarations: BackendDeclarationInput[];
}

export interface BackendIdentityVerificationRequest {
  digitalReference: string;
}

export interface BackendIdentityVerification {
  verificationId: string;
  verificationResult: BackendVerificationResult;
  verifiedAt: string;
  fallbackAvailable?: boolean | null;
}

export interface BackendIdentityDocumentCreate {
  documentType: BackendDocumentType;
  expiryDate: string;
  reference: string;
}

export interface BackendIdentityDocument {
  documentId: string;
  documentType: string;
  expiryDate: string;
}

export interface BackendScreeningRunRequest {
  runReference: string;
}

/** Received only to be discarded: no customer-facing field exposes it. */
export interface BackendRiskAssessment {
  riskAssessmentId: string;
  riskRating: 'LOW' | 'MEDIUM' | 'HIGH';
  riskScore: number;
  requiresEDD: boolean;
  assessedAt: string;
}

export interface BackendUser {
  id: string;
  email: string;
  displayName: string;
  role: string;
}

export interface BackendLoginResponse {
  token: string;
  expiresAt: string;
  user: BackendUser;
}
