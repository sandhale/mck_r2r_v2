/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  query Products {\n    products {\n      id\n      productCode\n      productType\n      name\n    }\n  }\n": typeof types.ProductsDocument,
    "\n  mutation CreateApplication($input: CreateApplicationInput!) {\n    createApplication(input: $input) {\n      application {\n        id\n        productCode\n        lifecycleState\n        version\n        product {\n          id\n          name\n          productType\n        }\n        eligibility {\n          isEligible\n          assessedAt\n        }\n      }\n    }\n  }\n": typeof types.CreateApplicationDocument,
    "\n  query ApplicationById($id: ID!) {\n    application(id: $id) {\n      id\n      productCode\n      lifecycleState\n      version\n      product {\n        id\n        name\n        productType\n      }\n      eligibility {\n        isEligible\n        assessedAt\n      }\n    }\n  }\n": typeof types.ApplicationByIdDocument,
    "\n  mutation SubmitDetails($input: SubmitDetailsInput!) {\n    submitDetails(input: $input) {\n      application {\n        id\n        productCode\n        lifecycleState\n        version\n        product {\n          id\n          name\n          productType\n        }\n        eligibility {\n          isEligible\n          assessedAt\n        }\n      }\n    }\n  }\n": typeof types.SubmitDetailsDocument,
    "\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      token\n      expiresAt\n      user {\n        id\n        email\n        displayName\n        role\n      }\n    }\n  }\n": typeof types.LoginDocument,
    "\n  mutation Logout {\n    logout {\n      success\n    }\n  }\n": typeof types.LogoutDocument,
    "\n  query Me {\n    me {\n      id\n      email\n      displayName\n      role\n    }\n  }\n": typeof types.MeDocument,
    "\n  query IdentityApplication($id: ID!) {\n    application(id: $id) {\n      id\n      productCode\n      lifecycleState\n      version\n      createdAt\n      updatedAt\n      product {\n        id\n        name\n        productType\n      }\n      identity {\n        verificationResult\n        verifiedAt\n        fallbackAvailable\n        document {\n          documentType\n          expiryDate\n        }\n      }\n    }\n  }\n": typeof types.IdentityApplicationDocument,
    "\n  mutation StartIdentityVerification($input: StartIdentityVerificationInput!) {\n    startIdentityVerification(input: $input) {\n      verification {\n        id\n        verificationResult\n        verifiedAt\n        fallbackAvailable\n      }\n      application {\n        id\n        lifecycleState\n        version\n        updatedAt\n        identity {\n          verificationResult\n          verifiedAt\n          fallbackAvailable\n          document {\n            documentType\n            expiryDate\n          }\n        }\n      }\n    }\n  }\n": typeof types.StartIdentityVerificationDocument,
    "\n  mutation SubmitIdentityDocument($input: SubmitIdentityDocumentInput!) {\n    submitIdentityDocument(input: $input) {\n      document {\n        id\n        documentType\n        expiryDate\n      }\n      application {\n        id\n        lifecycleState\n        version\n        updatedAt\n        identity {\n          verificationResult\n          verifiedAt\n          fallbackAvailable\n          document {\n            documentType\n            expiryDate\n          }\n        }\n      }\n    }\n  }\n": typeof types.SubmitIdentityDocumentDocument,
    "\n  mutation RunScreening($input: RunScreeningInput!) {\n    runScreening(input: $input) {\n      application {\n        id\n        lifecycleState\n        version\n        updatedAt\n      }\n    }\n  }\n": typeof types.RunScreeningDocument,
};
const documents: Documents = {
    "\n  query Products {\n    products {\n      id\n      productCode\n      productType\n      name\n    }\n  }\n": types.ProductsDocument,
    "\n  mutation CreateApplication($input: CreateApplicationInput!) {\n    createApplication(input: $input) {\n      application {\n        id\n        productCode\n        lifecycleState\n        version\n        product {\n          id\n          name\n          productType\n        }\n        eligibility {\n          isEligible\n          assessedAt\n        }\n      }\n    }\n  }\n": types.CreateApplicationDocument,
    "\n  query ApplicationById($id: ID!) {\n    application(id: $id) {\n      id\n      productCode\n      lifecycleState\n      version\n      product {\n        id\n        name\n        productType\n      }\n      eligibility {\n        isEligible\n        assessedAt\n      }\n    }\n  }\n": types.ApplicationByIdDocument,
    "\n  mutation SubmitDetails($input: SubmitDetailsInput!) {\n    submitDetails(input: $input) {\n      application {\n        id\n        productCode\n        lifecycleState\n        version\n        product {\n          id\n          name\n          productType\n        }\n        eligibility {\n          isEligible\n          assessedAt\n        }\n      }\n    }\n  }\n": types.SubmitDetailsDocument,
    "\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      token\n      expiresAt\n      user {\n        id\n        email\n        displayName\n        role\n      }\n    }\n  }\n": types.LoginDocument,
    "\n  mutation Logout {\n    logout {\n      success\n    }\n  }\n": types.LogoutDocument,
    "\n  query Me {\n    me {\n      id\n      email\n      displayName\n      role\n    }\n  }\n": types.MeDocument,
    "\n  query IdentityApplication($id: ID!) {\n    application(id: $id) {\n      id\n      productCode\n      lifecycleState\n      version\n      createdAt\n      updatedAt\n      product {\n        id\n        name\n        productType\n      }\n      identity {\n        verificationResult\n        verifiedAt\n        fallbackAvailable\n        document {\n          documentType\n          expiryDate\n        }\n      }\n    }\n  }\n": types.IdentityApplicationDocument,
    "\n  mutation StartIdentityVerification($input: StartIdentityVerificationInput!) {\n    startIdentityVerification(input: $input) {\n      verification {\n        id\n        verificationResult\n        verifiedAt\n        fallbackAvailable\n      }\n      application {\n        id\n        lifecycleState\n        version\n        updatedAt\n        identity {\n          verificationResult\n          verifiedAt\n          fallbackAvailable\n          document {\n            documentType\n            expiryDate\n          }\n        }\n      }\n    }\n  }\n": types.StartIdentityVerificationDocument,
    "\n  mutation SubmitIdentityDocument($input: SubmitIdentityDocumentInput!) {\n    submitIdentityDocument(input: $input) {\n      document {\n        id\n        documentType\n        expiryDate\n      }\n      application {\n        id\n        lifecycleState\n        version\n        updatedAt\n        identity {\n          verificationResult\n          verifiedAt\n          fallbackAvailable\n          document {\n            documentType\n            expiryDate\n          }\n        }\n      }\n    }\n  }\n": types.SubmitIdentityDocumentDocument,
    "\n  mutation RunScreening($input: RunScreeningInput!) {\n    runScreening(input: $input) {\n      application {\n        id\n        lifecycleState\n        version\n        updatedAt\n      }\n    }\n  }\n": types.RunScreeningDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = graphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function graphql(source: string): unknown;

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Products {\n    products {\n      id\n      productCode\n      productType\n      name\n    }\n  }\n"): (typeof documents)["\n  query Products {\n    products {\n      id\n      productCode\n      productType\n      name\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateApplication($input: CreateApplicationInput!) {\n    createApplication(input: $input) {\n      application {\n        id\n        productCode\n        lifecycleState\n        version\n        product {\n          id\n          name\n          productType\n        }\n        eligibility {\n          isEligible\n          assessedAt\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation CreateApplication($input: CreateApplicationInput!) {\n    createApplication(input: $input) {\n      application {\n        id\n        productCode\n        lifecycleState\n        version\n        product {\n          id\n          name\n          productType\n        }\n        eligibility {\n          isEligible\n          assessedAt\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ApplicationById($id: ID!) {\n    application(id: $id) {\n      id\n      productCode\n      lifecycleState\n      version\n      product {\n        id\n        name\n        productType\n      }\n      eligibility {\n        isEligible\n        assessedAt\n      }\n    }\n  }\n"): (typeof documents)["\n  query ApplicationById($id: ID!) {\n    application(id: $id) {\n      id\n      productCode\n      lifecycleState\n      version\n      product {\n        id\n        name\n        productType\n      }\n      eligibility {\n        isEligible\n        assessedAt\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SubmitDetails($input: SubmitDetailsInput!) {\n    submitDetails(input: $input) {\n      application {\n        id\n        productCode\n        lifecycleState\n        version\n        product {\n          id\n          name\n          productType\n        }\n        eligibility {\n          isEligible\n          assessedAt\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation SubmitDetails($input: SubmitDetailsInput!) {\n    submitDetails(input: $input) {\n      application {\n        id\n        productCode\n        lifecycleState\n        version\n        product {\n          id\n          name\n          productType\n        }\n        eligibility {\n          isEligible\n          assessedAt\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      token\n      expiresAt\n      user {\n        id\n        email\n        displayName\n        role\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      token\n      expiresAt\n      user {\n        id\n        email\n        displayName\n        role\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation Logout {\n    logout {\n      success\n    }\n  }\n"): (typeof documents)["\n  mutation Logout {\n    logout {\n      success\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Me {\n    me {\n      id\n      email\n      displayName\n      role\n    }\n  }\n"): (typeof documents)["\n  query Me {\n    me {\n      id\n      email\n      displayName\n      role\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query IdentityApplication($id: ID!) {\n    application(id: $id) {\n      id\n      productCode\n      lifecycleState\n      version\n      createdAt\n      updatedAt\n      product {\n        id\n        name\n        productType\n      }\n      identity {\n        verificationResult\n        verifiedAt\n        fallbackAvailable\n        document {\n          documentType\n          expiryDate\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query IdentityApplication($id: ID!) {\n    application(id: $id) {\n      id\n      productCode\n      lifecycleState\n      version\n      createdAt\n      updatedAt\n      product {\n        id\n        name\n        productType\n      }\n      identity {\n        verificationResult\n        verifiedAt\n        fallbackAvailable\n        document {\n          documentType\n          expiryDate\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation StartIdentityVerification($input: StartIdentityVerificationInput!) {\n    startIdentityVerification(input: $input) {\n      verification {\n        id\n        verificationResult\n        verifiedAt\n        fallbackAvailable\n      }\n      application {\n        id\n        lifecycleState\n        version\n        updatedAt\n        identity {\n          verificationResult\n          verifiedAt\n          fallbackAvailable\n          document {\n            documentType\n            expiryDate\n          }\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation StartIdentityVerification($input: StartIdentityVerificationInput!) {\n    startIdentityVerification(input: $input) {\n      verification {\n        id\n        verificationResult\n        verifiedAt\n        fallbackAvailable\n      }\n      application {\n        id\n        lifecycleState\n        version\n        updatedAt\n        identity {\n          verificationResult\n          verifiedAt\n          fallbackAvailable\n          document {\n            documentType\n            expiryDate\n          }\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SubmitIdentityDocument($input: SubmitIdentityDocumentInput!) {\n    submitIdentityDocument(input: $input) {\n      document {\n        id\n        documentType\n        expiryDate\n      }\n      application {\n        id\n        lifecycleState\n        version\n        updatedAt\n        identity {\n          verificationResult\n          verifiedAt\n          fallbackAvailable\n          document {\n            documentType\n            expiryDate\n          }\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation SubmitIdentityDocument($input: SubmitIdentityDocumentInput!) {\n    submitIdentityDocument(input: $input) {\n      document {\n        id\n        documentType\n        expiryDate\n      }\n      application {\n        id\n        lifecycleState\n        version\n        updatedAt\n        identity {\n          verificationResult\n          verifiedAt\n          fallbackAvailable\n          document {\n            documentType\n            expiryDate\n          }\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation RunScreening($input: RunScreeningInput!) {\n    runScreening(input: $input) {\n      application {\n        id\n        lifecycleState\n        version\n        updatedAt\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation RunScreening($input: RunScreeningInput!) {\n    runScreening(input: $input) {\n      application {\n        id\n        lifecycleState\n        version\n        updatedAt\n      }\n    }\n  }\n"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;