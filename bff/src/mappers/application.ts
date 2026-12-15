import type {
  BackendApplication,
  BackendIdentityDocument,
  BackendIdentityVerification,
  BackendProduct,
} from '../datasources/backend-types.js';

/** Parent value of the GraphQL `Application` type (codegen mapper). `product` is resolved separately. */
export interface ApplicationModel {
  id: string;
  productCode: string;
  lifecycleState: BackendApplication['lifecycleState'];
  createdAt: string;
  updatedAt: string;
  version: number;
  eligibility: { isEligible: boolean; assessedAt: string } | null;
  identity: {
    verificationResult: 'PASSED' | 'FAILED' | 'PENDING';
    verifiedAt: string | null;
    fallbackAvailable: boolean;
    document: { documentType: 'PASSPORT' | 'DRIVING_LICENCE'; expiryDate: string } | null;
  } | null;
}

export function toApplication(a: BackendApplication): ApplicationModel {
  return {
    id: a.applicationId,
    productCode: a.productCode,
    lifecycleState: a.lifecycleState,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    version: a.version,
    eligibility: a.eligibility ? { isEligible: a.eligibility.isEligible, assessedAt: a.eligibility.assessedAt } : null,
    identity: a.identity
      ? {
          verificationResult: a.identity.verificationResult,
          verifiedAt: a.identity.verifiedAt ?? null,
          fallbackAvailable: a.identity.fallbackAvailable,
          document: a.identity.document
            ? { documentType: a.identity.document.documentType, expiryDate: a.identity.document.expiryDate }
            : null,
        }
      : null,
  };
}

export function toProduct(p: BackendProduct) {
  return { id: p.productCode, productCode: p.productCode, productType: p.productType, name: p.name };
}

export function toVerification(v: BackendIdentityVerification) {
  return {
    id: v.verificationId,
    verificationResult: v.verificationResult,
    verifiedAt: v.verifiedAt,
    fallbackAvailable: v.fallbackAvailable ?? false,
  };
}

export function toDocument(d: BackendIdentityDocument) {
  return {
    id: d.documentId,
    documentType: d.documentType as 'PASSPORT' | 'DRIVING_LICENCE',
    expiryDate: d.expiryDate,
  };
}
