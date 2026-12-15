import type { GraphQLResolveInfo, GraphQLScalarType, GraphQLScalarTypeConfig } from 'graphql';
import type { ApplicationModel } from '../mappers/application.js';
import type { GraphQLContext } from '../context.js';
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;
export type RequireFields<T, K extends keyof T> = Omit<T, K> & { [P in K]-?: NonNullable<T[P]> };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  /** Calendar date, YYYY-MM-DD. */
  Date: { input: Date; output: string | Date; }
  /** ISO-8601 UTC instant. */
  DateTime: { input: Date; output: string | Date; }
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
  eligibility: Maybe<Eligibility>;
  id: Scalars['ID']['output'];
  /** Latest identity state; null until a digital check has been requested. Never carries screening data. */
  identity: Maybe<IdentityStatus>;
  lifecycleState: LifecycleState;
  /** Resolved from the product list; null if that lookup fails. */
  product: Maybe<Product>;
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
  document: Maybe<IdentityDocumentSummary>;
  fallbackAvailable: Scalars['Boolean']['output'];
  verificationResult: VerificationResult;
  verifiedAt: Maybe<Scalars['DateTime']['output']>;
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
  application: Maybe<Application>;
  /** The signed-in user, or null when the request carries no valid session. */
  me: Maybe<User>;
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
  application: Maybe<Application>;
};

export type StartIdentityVerificationInput = {
  applicationId: Scalars['ID']['input'];
  digitalReference: Scalars['String']['input'];
};

export type StartIdentityVerificationPayload = {
  __typename?: 'StartIdentityVerificationPayload';
  application: Maybe<Application>;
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
  application: Maybe<Application>;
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



export type ResolverTypeWrapper<T> = Promise<T> | T;


export type ResolverWithResolve<TResult, TParent, TContext, TArgs> = {
  resolve: ResolverFn<TResult, TParent, TContext, TArgs>;
};
export type Resolver<TResult, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> = ResolverFn<TResult, TParent, TContext, TArgs> | ResolverWithResolve<TResult, TParent, TContext, TArgs>;

export type ResolverFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => Promise<TResult> | TResult;

export type SubscriptionSubscribeFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => AsyncIterable<TResult> | Promise<AsyncIterable<TResult>>;

export type SubscriptionResolveFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;

export interface SubscriptionSubscriberObject<TResult, TKey extends string, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<{ [key in TKey]: TResult }, TParent, TContext, TArgs>;
  resolve?: SubscriptionResolveFn<TResult, { [key in TKey]: TResult }, TContext, TArgs>;
}

export interface SubscriptionResolverObject<TResult, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<any, TParent, TContext, TArgs>;
  resolve: SubscriptionResolveFn<TResult, any, TContext, TArgs>;
}

export type SubscriptionObject<TResult, TKey extends string, TParent, TContext, TArgs> =
  | SubscriptionSubscriberObject<TResult, TKey, TParent, TContext, TArgs>
  | SubscriptionResolverObject<TResult, TParent, TContext, TArgs>;

export type SubscriptionResolver<TResult, TKey extends string, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> =
  | ((...args: any[]) => SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>)
  | SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>;

export type TypeResolveFn<TTypes, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>> = (
  parent: TParent,
  context: TContext,
  info: GraphQLResolveInfo
) => Maybe<TTypes> | Promise<Maybe<TTypes>>;

export type IsTypeOfResolverFn<T = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>> = (obj: T, context: TContext, info: GraphQLResolveInfo) => boolean | Promise<boolean>;

export type NextResolverFn<T> = () => Promise<T>;

export type DirectiveResolverFn<TResult = Record<PropertyKey, never>, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> = (
  next: NextResolverFn<TResult>,
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;





/** Mapping between all available schema types and the resolvers types */
export type ResolversTypes = {
  AddressInput: AddressInput;
  Application: ResolverTypeWrapper<ApplicationModel>;
  Boolean: ResolverTypeWrapper<Scalars['Boolean']['output']>;
  CreateApplicationInput: CreateApplicationInput;
  CreateApplicationPayload: ResolverTypeWrapper<Omit<CreateApplicationPayload, 'application'> & { application: ResolversTypes['Application'] }>;
  Date: ResolverTypeWrapper<Scalars['Date']['output']>;
  DateTime: ResolverTypeWrapper<Scalars['DateTime']['output']>;
  DeclarationInput: DeclarationInput;
  Eligibility: ResolverTypeWrapper<Eligibility>;
  ID: ResolverTypeWrapper<Scalars['ID']['output']>;
  IdentityDocument: ResolverTypeWrapper<IdentityDocument>;
  IdentityDocumentSummary: ResolverTypeWrapper<IdentityDocumentSummary>;
  IdentityDocumentType: IdentityDocumentType;
  IdentityStatus: ResolverTypeWrapper<IdentityStatus>;
  IdentityVerification: ResolverTypeWrapper<IdentityVerification>;
  Int: ResolverTypeWrapper<Scalars['Int']['output']>;
  LifecycleState: LifecycleState;
  LoginInput: LoginInput;
  LoginPayload: ResolverTypeWrapper<LoginPayload>;
  LogoutPayload: ResolverTypeWrapper<LogoutPayload>;
  Mutation: ResolverTypeWrapper<Record<PropertyKey, never>>;
  Product: ResolverTypeWrapper<Product>;
  ProductType: ProductType;
  Query: ResolverTypeWrapper<Record<PropertyKey, never>>;
  RunScreeningInput: RunScreeningInput;
  RunScreeningPayload: ResolverTypeWrapper<Omit<RunScreeningPayload, 'application'> & { application?: Maybe<ResolversTypes['Application']> }>;
  StartIdentityVerificationInput: StartIdentityVerificationInput;
  StartIdentityVerificationPayload: ResolverTypeWrapper<Omit<StartIdentityVerificationPayload, 'application'> & { application?: Maybe<ResolversTypes['Application']> }>;
  String: ResolverTypeWrapper<Scalars['String']['output']>;
  SubmitDetailsInput: SubmitDetailsInput;
  SubmitDetailsPayload: ResolverTypeWrapper<Omit<SubmitDetailsPayload, 'application'> & { application: ResolversTypes['Application'] }>;
  SubmitIdentityDocumentInput: SubmitIdentityDocumentInput;
  SubmitIdentityDocumentPayload: ResolverTypeWrapper<Omit<SubmitIdentityDocumentPayload, 'application'> & { application?: Maybe<ResolversTypes['Application']> }>;
  User: ResolverTypeWrapper<User>;
  VerificationResult: VerificationResult;
};

/** Mapping between all available schema types and the resolvers parents */
export type ResolversParentTypes = {
  AddressInput: AddressInput;
  Application: ApplicationModel;
  Boolean: Scalars['Boolean']['output'];
  CreateApplicationInput: CreateApplicationInput;
  CreateApplicationPayload: Omit<CreateApplicationPayload, 'application'> & { application: ResolversParentTypes['Application'] };
  Date: Scalars['Date']['output'];
  DateTime: Scalars['DateTime']['output'];
  DeclarationInput: DeclarationInput;
  Eligibility: Eligibility;
  ID: Scalars['ID']['output'];
  IdentityDocument: IdentityDocument;
  IdentityDocumentSummary: IdentityDocumentSummary;
  IdentityStatus: IdentityStatus;
  IdentityVerification: IdentityVerification;
  Int: Scalars['Int']['output'];
  LoginInput: LoginInput;
  LoginPayload: LoginPayload;
  LogoutPayload: LogoutPayload;
  Mutation: Record<PropertyKey, never>;
  Product: Product;
  Query: Record<PropertyKey, never>;
  RunScreeningInput: RunScreeningInput;
  RunScreeningPayload: Omit<RunScreeningPayload, 'application'> & { application?: Maybe<ResolversParentTypes['Application']> };
  StartIdentityVerificationInput: StartIdentityVerificationInput;
  StartIdentityVerificationPayload: Omit<StartIdentityVerificationPayload, 'application'> & { application?: Maybe<ResolversParentTypes['Application']> };
  String: Scalars['String']['output'];
  SubmitDetailsInput: SubmitDetailsInput;
  SubmitDetailsPayload: Omit<SubmitDetailsPayload, 'application'> & { application: ResolversParentTypes['Application'] };
  SubmitIdentityDocumentInput: SubmitIdentityDocumentInput;
  SubmitIdentityDocumentPayload: Omit<SubmitIdentityDocumentPayload, 'application'> & { application?: Maybe<ResolversParentTypes['Application']> };
  User: User;
};

export type ApplicationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Application'] = ResolversParentTypes['Application']> = {
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  eligibility?: Resolver<Maybe<ResolversTypes['Eligibility']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  identity?: Resolver<Maybe<ResolversTypes['IdentityStatus']>, ParentType, ContextType>;
  lifecycleState?: Resolver<ResolversTypes['LifecycleState'], ParentType, ContextType>;
  product?: Resolver<Maybe<ResolversTypes['Product']>, ParentType, ContextType>;
  productCode?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  version?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type CreateApplicationPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['CreateApplicationPayload'] = ResolversParentTypes['CreateApplicationPayload']> = {
  application?: Resolver<ResolversTypes['Application'], ParentType, ContextType>;
};

export interface DateScalarConfig extends GraphQLScalarTypeConfig<ResolversTypes['Date'], any> {
  name: 'Date';
}

export interface DateTimeScalarConfig extends GraphQLScalarTypeConfig<ResolversTypes['DateTime'], any> {
  name: 'DateTime';
}

export type EligibilityResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Eligibility'] = ResolversParentTypes['Eligibility']> = {
  assessedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  isEligible?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type IdentityDocumentResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['IdentityDocument'] = ResolversParentTypes['IdentityDocument']> = {
  documentType?: Resolver<ResolversTypes['IdentityDocumentType'], ParentType, ContextType>;
  expiryDate?: Resolver<ResolversTypes['Date'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
};

export type IdentityDocumentSummaryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['IdentityDocumentSummary'] = ResolversParentTypes['IdentityDocumentSummary']> = {
  documentType?: Resolver<ResolversTypes['IdentityDocumentType'], ParentType, ContextType>;
  expiryDate?: Resolver<ResolversTypes['Date'], ParentType, ContextType>;
};

export type IdentityStatusResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['IdentityStatus'] = ResolversParentTypes['IdentityStatus']> = {
  document?: Resolver<Maybe<ResolversTypes['IdentityDocumentSummary']>, ParentType, ContextType>;
  fallbackAvailable?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  verificationResult?: Resolver<ResolversTypes['VerificationResult'], ParentType, ContextType>;
  verifiedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
};

export type IdentityVerificationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['IdentityVerification'] = ResolversParentTypes['IdentityVerification']> = {
  fallbackAvailable?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  verificationResult?: Resolver<ResolversTypes['VerificationResult'], ParentType, ContextType>;
  verifiedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type LoginPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LoginPayload'] = ResolversParentTypes['LoginPayload']> = {
  expiresAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  token?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  user?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
};

export type LogoutPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LogoutPayload'] = ResolversParentTypes['LogoutPayload']> = {
  success?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type MutationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Mutation'] = ResolversParentTypes['Mutation']> = {
  createApplication?: Resolver<ResolversTypes['CreateApplicationPayload'], ParentType, ContextType, RequireFields<MutationCreateApplicationArgs, 'input'>>;
  login?: Resolver<ResolversTypes['LoginPayload'], ParentType, ContextType, RequireFields<MutationLoginArgs, 'input'>>;
  logout?: Resolver<ResolversTypes['LogoutPayload'], ParentType, ContextType>;
  runScreening?: Resolver<ResolversTypes['RunScreeningPayload'], ParentType, ContextType, RequireFields<MutationRunScreeningArgs, 'input'>>;
  startIdentityVerification?: Resolver<ResolversTypes['StartIdentityVerificationPayload'], ParentType, ContextType, RequireFields<MutationStartIdentityVerificationArgs, 'input'>>;
  submitDetails?: Resolver<ResolversTypes['SubmitDetailsPayload'], ParentType, ContextType, RequireFields<MutationSubmitDetailsArgs, 'input'>>;
  submitIdentityDocument?: Resolver<ResolversTypes['SubmitIdentityDocumentPayload'], ParentType, ContextType, RequireFields<MutationSubmitIdentityDocumentArgs, 'input'>>;
};

export type ProductResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Product'] = ResolversParentTypes['Product']> = {
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  productCode?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  productType?: Resolver<ResolversTypes['ProductType'], ParentType, ContextType>;
};

export type QueryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Query'] = ResolversParentTypes['Query']> = {
  application?: Resolver<Maybe<ResolversTypes['Application']>, ParentType, ContextType, RequireFields<QueryApplicationArgs, 'id'>>;
  me?: Resolver<Maybe<ResolversTypes['User']>, ParentType, ContextType>;
  products?: Resolver<Array<ResolversTypes['Product']>, ParentType, ContextType>;
};

export type RunScreeningPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['RunScreeningPayload'] = ResolversParentTypes['RunScreeningPayload']> = {
  application?: Resolver<Maybe<ResolversTypes['Application']>, ParentType, ContextType>;
};

export type StartIdentityVerificationPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['StartIdentityVerificationPayload'] = ResolversParentTypes['StartIdentityVerificationPayload']> = {
  application?: Resolver<Maybe<ResolversTypes['Application']>, ParentType, ContextType>;
  verification?: Resolver<ResolversTypes['IdentityVerification'], ParentType, ContextType>;
};

export type SubmitDetailsPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['SubmitDetailsPayload'] = ResolversParentTypes['SubmitDetailsPayload']> = {
  application?: Resolver<ResolversTypes['Application'], ParentType, ContextType>;
};

export type SubmitIdentityDocumentPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['SubmitIdentityDocumentPayload'] = ResolversParentTypes['SubmitIdentityDocumentPayload']> = {
  application?: Resolver<Maybe<ResolversTypes['Application']>, ParentType, ContextType>;
  document?: Resolver<ResolversTypes['IdentityDocument'], ParentType, ContextType>;
};

export type UserResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['User'] = ResolversParentTypes['User']> = {
  displayName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  role?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type Resolvers<ContextType = GraphQLContext> = {
  Application?: ApplicationResolvers<ContextType>;
  CreateApplicationPayload?: CreateApplicationPayloadResolvers<ContextType>;
  Date?: GraphQLScalarType;
  DateTime?: GraphQLScalarType;
  Eligibility?: EligibilityResolvers<ContextType>;
  IdentityDocument?: IdentityDocumentResolvers<ContextType>;
  IdentityDocumentSummary?: IdentityDocumentSummaryResolvers<ContextType>;
  IdentityStatus?: IdentityStatusResolvers<ContextType>;
  IdentityVerification?: IdentityVerificationResolvers<ContextType>;
  LoginPayload?: LoginPayloadResolvers<ContextType>;
  LogoutPayload?: LogoutPayloadResolvers<ContextType>;
  Mutation?: MutationResolvers<ContextType>;
  Product?: ProductResolvers<ContextType>;
  Query?: QueryResolvers<ContextType>;
  RunScreeningPayload?: RunScreeningPayloadResolvers<ContextType>;
  StartIdentityVerificationPayload?: StartIdentityVerificationPayloadResolvers<ContextType>;
  SubmitDetailsPayload?: SubmitDetailsPayloadResolvers<ContextType>;
  SubmitIdentityDocumentPayload?: SubmitIdentityDocumentPayloadResolvers<ContextType>;
  User?: UserResolvers<ContextType>;
};

