import { graphql } from './__generated__';
import type { IdentityApplicationQuery } from './__generated__/graphql';

/** `application(id)` with the identity block and `updatedAt`; shares the cache entry of `ApplicationById`. */
export const IDENTITY_APPLICATION_QUERY = graphql(`
  query IdentityApplication($id: ID!) {
    application(id: $id) {
      id
      productCode
      lifecycleState
      version
      createdAt
      updatedAt
      product {
        id
        name
        productType
      }
      identity {
        verificationResult
        verifiedAt
        fallbackAvailable
        document {
          documentType
          expiryDate
        }
      }
    }
  }
`);

export const START_IDENTITY_VERIFICATION_MUTATION = graphql(`
  mutation StartIdentityVerification($input: StartIdentityVerificationInput!) {
    startIdentityVerification(input: $input) {
      verification {
        id
        verificationResult
        verifiedAt
        fallbackAvailable
      }
      application {
        id
        lifecycleState
        version
        updatedAt
        identity {
          verificationResult
          verifiedAt
          fallbackAvailable
          document {
            documentType
            expiryDate
          }
        }
      }
    }
  }
`);

export const SUBMIT_IDENTITY_DOCUMENT_MUTATION = graphql(`
  mutation SubmitIdentityDocument($input: SubmitIdentityDocumentInput!) {
    submitIdentityDocument(input: $input) {
      document {
        id
        documentType
        expiryDate
      }
      application {
        id
        lifecycleState
        version
        updatedAt
        identity {
          verificationResult
          verifiedAt
          fallbackAvailable
          document {
            documentType
            expiryDate
          }
        }
      }
    }
  }
`);

/** The payload carries only the application: screening results are never exposed to the customer. */
export const RUN_SCREENING_MUTATION = graphql(`
  mutation RunScreening($input: RunScreeningInput!) {
    runScreening(input: $input) {
      application {
        id
        lifecycleState
        version
        updatedAt
      }
    }
  }
`);

export type IdentityApplication = NonNullable<IdentityApplicationQuery['application']>;
