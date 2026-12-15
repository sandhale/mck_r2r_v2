/* eslint-disable */
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';
export type Maybe<T> = T | null;
export type InputMaybe<T> = T | null | undefined;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  /** Calendar date, YYYY-MM-DD. */
  Date: { input: string; output: string; }
  /** ISO-8601 UTC instant. */
  DateTime: { input: string; output: string; }
};

export type AddressInput = {
  city: Scalars['String']['input'];
  countryCode: Scalars['String']['input'];
  fromDate: Scalars['Date']['input'];
  line1: Scalars['String']['input'];
  line2?: InputMaybe<Scalars['String']['input']>;
  postcode: Scalars['String']['input'];
  toDate?: InputMaybe<Scalars['Date']['input']>;
};

export type Application = {
  __typename?: 'Application';
  createdAt: Scalars['DateTime']['output'];
  /** Null until details have been submitted. */
  eligibility?: Maybe<Eligibility>;
  id: Scalars['ID']['output'];
  /** Latest identity state; null until a digital check has been requested. Never carries screening data. */
  identity?: Maybe<IdentityStatus>;
  lifecycleState: LifecycleState;
  /** Resolved from the product list; null if that lookup fails. */
  product?: Maybe<Product>;
  productCode: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
  version: Scalars['Int']['output'];
};

export type CreateApplicationInput = {
  productCode: Scalars['String']['input'];
};

export type CreateApplicationPayload = {
  __typename?: 'CreateApplicationPayload';
  application: Application;
};

export type DeclarationInput = {
  declarationType: Scalars['String']['input'];
  declaredValue: Scalars['String']['input'];
};

/** Outcome of the product-rule eligibility assessment recorded with the details. */
export type Eligibility = {
  __typename?: 'Eligibility';
  assessedAt: Scalars['DateTime']['output'];
  isEligible: Scalars['Boolean']['output'];
};

export type IdentityDocument = {
  __typename?: 'IdentityDocument';
  documentType: IdentityDocumentType;
  expiryDate: Scalars['Date']['output'];
  id: Scalars['ID']['output'];
};

/** Metadata of a backup identity document. The protected reference is never returned. */
export type IdentityDocumentSummary = {
  __typename?: 'IdentityDocumentSummary';
  documentType: IdentityDocumentType;
  expiryDate: Scalars['Date']['output'];
};

export type IdentityDocumentType =
  | 'DRIVING_LICENCE'
  | 'PASSPORT';

export type IdentityStatus = {
  __typename?: 'IdentityStatus';
  document?: Maybe<IdentityDocumentSummary>;
  fallbackAvailable: Scalars['Boolean']['output'];
  verificationResult: VerificationResult;
  verifiedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type IdentityVerification = {
  __typename?: 'IdentityVerification';
  /** True when the digital check failed and a fallback document may be submitted. */
  fallbackAvailable: Scalars['Boolean']['output'];
  id: Scalars['ID']['output'];
  verificationResult: VerificationResult;
  verifiedAt: Scalars['DateTime']['output'];
};

/** Onboarding stages visible to the applicant. Terminal and later states are out of scope. */
export type LifecycleState =
  | 'DETAILS_CAPTURED'
  | 'IDENTITY_PENDING'
  | 'SCREENING'
  | 'STARTED';

export type LoginInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

export type LoginPayload = {
  __typename?: 'LoginPayload';
  expiresAt: Scalars['DateTime']['output'];
  /** Bearer token; the client sends it as the Authorization header. */
  token: Scalars['String']['output'];
  user: User;
};

export type LogoutPayload = {
  __typename?: 'LogoutPayload';
  success: Scalars['Boolean']['output'];
};

export type Mutation = {
  __typename?: 'Mutation';
  /** Start an application in STARTED. The client sets the Idempotency-Key request header; the BFF forwards it. */
  createApplication: CreateApplicationPayload;
  /** Sign in with email and password. */
  login: LoginPayload;
  /** Revoke the current session. */
  logout: LogoutPayload;
  /** Trigger server-side screening (FR-004). Results are never returned to the customer. */
  runScreening: RunScreeningPayload;
  /** Start digital identity verification (FR-003). */
  startIdentityVerification: StartIdentityVerificationPayload;
  /** Replace personal details, address history and declarations (FR-002). */
  submitDetails: SubmitDetailsPayload;
  /** Submit fallback identity document metadata after a failed digital result (FR-003). */
  submitIdentityDocument: SubmitIdentityDocumentPayload;
};


export type MutationCreateApplicationArgs = {
  input: CreateApplicationInput;
};


export type MutationLoginArgs = {
  input: LoginInput;
};


export type MutationRunScreeningArgs = {
  input: RunScreeningInput;
};


export type MutationStartIdentityVerificationArgs = {
  input: StartIdentityVerificationInput;
};


export type MutationSubmitDetailsArgs = {
  input: SubmitDetailsInput;
};


export type MutationSubmitIdentityDocumentArgs = {
  input: SubmitIdentityDocumentInput;
};

/** A current or savings account product. */
export type Product = {
  __typename?: 'Product';
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  productCode: Scalars['String']['output'];
  productType: ProductType;
};

export type ProductType =
  | 'CURRENT'
  | 'SAVINGS';

export type Query = {
  __typename?: 'Query';
  /** An application owned by the signed-in applicant (resume). Ownership is enforced by the backend. */
  application?: Maybe<Application>;
  /** The signed-in user, or null when the request carries no valid session. */
  me?: Maybe<User>;
  /** Active current and savings products an applicant can choose from. */
  products: Array<Product>;
};


export type QueryApplicationArgs = {
  id: Scalars['ID']['input'];
};

export type RunScreeningInput = {
  applicationId: Scalars['ID']['input'];
  runReference: Scalars['String']['input'];
};

/** Screening runs server-side; the payload deliberately carries no screening or risk result. */
export type RunScreeningPayload = {
  __typename?: 'RunScreeningPayload';
  application?: Maybe<Application>;
};

export type StartIdentityVerificationInput = {
  applicationId: Scalars['ID']['input'];
  digitalReference: Scalars['String']['input'];
};

export type StartIdentityVerificationPayload = {
  __typename?: 'StartIdentityVerificationPayload';
  application?: Maybe<Application>;
  verification: IdentityVerification;
};

export type SubmitDetailsInput = {
  addresses: Array<AddressInput>;
  applicationId: Scalars['ID']['input'];
  dateOfBirth: Scalars['Date']['input'];
  declarations: Array<DeclarationInput>;
  familyName: Scalars['String']['input'];
  givenName: Scalars['String']['input'];
};

export type SubmitDetailsPayload = {
  __typename?: 'SubmitDetailsPayload';
  application: Application;
};

export type SubmitIdentityDocumentInput = {
  applicationId: Scalars['ID']['input'];
  documentType: IdentityDocumentType;
  expiryDate: Scalars['Date']['input'];
  reference: Scalars['String']['input'];
};

export type SubmitIdentityDocumentPayload = {
  __typename?: 'SubmitIdentityDocumentPayload';
  application?: Maybe<Application>;
  document: IdentityDocument;
};

/** The authenticated applicant. */
export type User = {
  __typename?: 'User';
  displayName: Scalars['String']['output'];
  email: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  role: Scalars['String']['output'];
};

export type VerificationResult =
  | 'FAILED'
  | 'PASSED'
  | 'PENDING';

export type ProductsQueryVariables = Exact<{ [key: string]: never; }>;


export type ProductsQuery = { __typename?: 'Query', products: Array<{ __typename?: 'Product', id: string, productCode: string, productType: ProductType, name: string }> };

export type CreateApplicationMutationVariables = Exact<{
  input: CreateApplicationInput;
}>;


export type CreateApplicationMutation = { __typename?: 'Mutation', createApplication: { __typename?: 'CreateApplicationPayload', application: { __typename?: 'Application', id: string, productCode: string, lifecycleState: LifecycleState, version: number, product?: { __typename?: 'Product', id: string, name: string, productType: ProductType } | null, eligibility?: { __typename?: 'Eligibility', isEligible: boolean, assessedAt: string } | null } } };

export type ApplicationByIdQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type ApplicationByIdQuery = { __typename?: 'Query', application?: { __typename?: 'Application', id: string, productCode: string, lifecycleState: LifecycleState, version: number, product?: { __typename?: 'Product', id: string, name: string, productType: ProductType } | null, eligibility?: { __typename?: 'Eligibility', isEligible: boolean, assessedAt: string } | null } | null };

export type SubmitDetailsMutationVariables = Exact<{
  input: SubmitDetailsInput;
}>;


export type SubmitDetailsMutation = { __typename?: 'Mutation', submitDetails: { __typename?: 'SubmitDetailsPayload', application: { __typename?: 'Application', id: string, productCode: string, lifecycleState: LifecycleState, version: number, product?: { __typename?: 'Product', id: string, name: string, productType: ProductType } | null, eligibility?: { __typename?: 'Eligibility', isEligible: boolean, assessedAt: string } | null } } };

export type LoginMutationVariables = Exact<{
  input: LoginInput;
}>;


export type LoginMutation = { __typename?: 'Mutation', login: { __typename?: 'LoginPayload', token: string, expiresAt: string, user: { __typename?: 'User', id: string, email: string, displayName: string, role: string } } };

export type LogoutMutationVariables = Exact<{ [key: string]: never; }>;


export type LogoutMutation = { __typename?: 'Mutation', logout: { __typename?: 'LogoutPayload', success: boolean } };

export type MeQueryVariables = Exact<{ [key: string]: never; }>;


export type MeQuery = { __typename?: 'Query', me?: { __typename?: 'User', id: string, email: string, displayName: string, role: string } | null };

export type IdentityApplicationQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type IdentityApplicationQuery = { __typename?: 'Query', application?: { __typename?: 'Application', id: string, productCode: string, lifecycleState: LifecycleState, version: number, createdAt: string, updatedAt: string, product?: { __typename?: 'Product', id: string, name: string, productType: ProductType } | null, identity?: { __typename?: 'IdentityStatus', verificationResult: VerificationResult, verifiedAt?: string | null, fallbackAvailable: boolean, document?: { __typename?: 'IdentityDocumentSummary', documentType: IdentityDocumentType, expiryDate: string } | null } | null } | null };

export type StartIdentityVerificationMutationVariables = Exact<{
  input: StartIdentityVerificationInput;
}>;


export type StartIdentityVerificationMutation = { __typename?: 'Mutation', startIdentityVerification: { __typename?: 'StartIdentityVerificationPayload', verification: { __typename?: 'IdentityVerification', id: string, verificationResult: VerificationResult, verifiedAt: string, fallbackAvailable: boolean }, application?: { __typename?: 'Application', id: string, lifecycleState: LifecycleState, version: number, updatedAt: string, identity?: { __typename?: 'IdentityStatus', verificationResult: VerificationResult, verifiedAt?: string | null, fallbackAvailable: boolean, document?: { __typename?: 'IdentityDocumentSummary', documentType: IdentityDocumentType, expiryDate: string } | null } | null } | null } };

export type SubmitIdentityDocumentMutationVariables = Exact<{
  input: SubmitIdentityDocumentInput;
}>;


export type SubmitIdentityDocumentMutation = { __typename?: 'Mutation', submitIdentityDocument: { __typename?: 'SubmitIdentityDocumentPayload', document: { __typename?: 'IdentityDocument', id: string, documentType: IdentityDocumentType, expiryDate: string }, application?: { __typename?: 'Application', id: string, lifecycleState: LifecycleState, version: number, updatedAt: string, identity?: { __typename?: 'IdentityStatus', verificationResult: VerificationResult, verifiedAt?: string | null, fallbackAvailable: boolean, document?: { __typename?: 'IdentityDocumentSummary', documentType: IdentityDocumentType, expiryDate: string } | null } | null } | null } };

export type RunScreeningMutationVariables = Exact<{
  input: RunScreeningInput;
}>;


export type RunScreeningMutation = { __typename?: 'Mutation', runScreening: { __typename?: 'RunScreeningPayload', application?: { __typename?: 'Application', id: string, lifecycleState: LifecycleState, version: number, updatedAt: string } | null } };


export const ProductsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Products"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"products"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"productCode"}},{"kind":"Field","name":{"kind":"Name","value":"productType"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}}]}}]} as unknown as DocumentNode<ProductsQuery, ProductsQueryVariables>;
export const CreateApplicationDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateApplication"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"CreateApplicationInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createApplication"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"application"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"productCode"}},{"kind":"Field","name":{"kind":"Name","value":"lifecycleState"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"product"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"productType"}}]}},{"kind":"Field","name":{"kind":"Name","value":"eligibility"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"isEligible"}},{"kind":"Field","name":{"kind":"Name","value":"assessedAt"}}]}}]}}]}}]}}]} as unknown as DocumentNode<CreateApplicationMutation, CreateApplicationMutationVariables>;
export const ApplicationByIdDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"ApplicationById"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"application"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"productCode"}},{"kind":"Field","name":{"kind":"Name","value":"lifecycleState"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"product"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"productType"}}]}},{"kind":"Field","name":{"kind":"Name","value":"eligibility"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"isEligible"}},{"kind":"Field","name":{"kind":"Name","value":"assessedAt"}}]}}]}}]}}]} as unknown as DocumentNode<ApplicationByIdQuery, ApplicationByIdQueryVariables>;
export const SubmitDetailsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SubmitDetails"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SubmitDetailsInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"submitDetails"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"application"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"productCode"}},{"kind":"Field","name":{"kind":"Name","value":"lifecycleState"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"product"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"productType"}}]}},{"kind":"Field","name":{"kind":"Name","value":"eligibility"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"isEligible"}},{"kind":"Field","name":{"kind":"Name","value":"assessedAt"}}]}}]}}]}}]}}]} as unknown as DocumentNode<SubmitDetailsMutation, SubmitDetailsMutationVariables>;
export const LoginDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"Login"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"LoginInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"login"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"token"}},{"kind":"Field","name":{"kind":"Name","value":"expiresAt"}},{"kind":"Field","name":{"kind":"Name","value":"user"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"displayName"}},{"kind":"Field","name":{"kind":"Name","value":"role"}}]}}]}}]}}]} as unknown as DocumentNode<LoginMutation, LoginMutationVariables>;
export const LogoutDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"Logout"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"logout"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"success"}}]}}]}}]} as unknown as DocumentNode<LogoutMutation, LogoutMutationVariables>;
export const MeDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Me"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"me"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"displayName"}},{"kind":"Field","name":{"kind":"Name","value":"role"}}]}}]}}]} as unknown as DocumentNode<MeQuery, MeQueryVariables>;
export const IdentityApplicationDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"IdentityApplication"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"application"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"productCode"}},{"kind":"Field","name":{"kind":"Name","value":"lifecycleState"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}},{"kind":"Field","name":{"kind":"Name","value":"product"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"productType"}}]}},{"kind":"Field","name":{"kind":"Name","value":"identity"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"verificationResult"}},{"kind":"Field","name":{"kind":"Name","value":"verifiedAt"}},{"kind":"Field","name":{"kind":"Name","value":"fallbackAvailable"}},{"kind":"Field","name":{"kind":"Name","value":"document"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"documentType"}},{"kind":"Field","name":{"kind":"Name","value":"expiryDate"}}]}}]}}]}}]}}]} as unknown as DocumentNode<IdentityApplicationQuery, IdentityApplicationQueryVariables>;
export const StartIdentityVerificationDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"StartIdentityVerification"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"StartIdentityVerificationInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"startIdentityVerification"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"verification"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"verificationResult"}},{"kind":"Field","name":{"kind":"Name","value":"verifiedAt"}},{"kind":"Field","name":{"kind":"Name","value":"fallbackAvailable"}}]}},{"kind":"Field","name":{"kind":"Name","value":"application"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"lifecycleState"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}},{"kind":"Field","name":{"kind":"Name","value":"identity"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"verificationResult"}},{"kind":"Field","name":{"kind":"Name","value":"verifiedAt"}},{"kind":"Field","name":{"kind":"Name","value":"fallbackAvailable"}},{"kind":"Field","name":{"kind":"Name","value":"document"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"documentType"}},{"kind":"Field","name":{"kind":"Name","value":"expiryDate"}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<StartIdentityVerificationMutation, StartIdentityVerificationMutationVariables>;
export const SubmitIdentityDocumentDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SubmitIdentityDocument"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SubmitIdentityDocumentInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"submitIdentityDocument"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"document"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"documentType"}},{"kind":"Field","name":{"kind":"Name","value":"expiryDate"}}]}},{"kind":"Field","name":{"kind":"Name","value":"application"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"lifecycleState"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}},{"kind":"Field","name":{"kind":"Name","value":"identity"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"verificationResult"}},{"kind":"Field","name":{"kind":"Name","value":"verifiedAt"}},{"kind":"Field","name":{"kind":"Name","value":"fallbackAvailable"}},{"kind":"Field","name":{"kind":"Name","value":"document"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"documentType"}},{"kind":"Field","name":{"kind":"Name","value":"expiryDate"}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<SubmitIdentityDocumentMutation, SubmitIdentityDocumentMutationVariables>;
export const RunScreeningDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"RunScreening"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"RunScreeningInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"runScreening"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"application"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"lifecycleState"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}}]}}]}}]}}]} as unknown as DocumentNode<RunScreeningMutation, RunScreeningMutationVariables>;