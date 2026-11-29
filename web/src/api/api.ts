// @ts-nocheck
/* tslint:disable */
/* eslint-disable */
/**
 * Sverto Personal Finance API
 * A comprehensive personal finance management API for tracking investments, expenses, and net worth over time. Features include transaction management, portfolio tracking, asset management, and detailed financial reporting.  # Sverto Personal Finance API  A comprehensive REST API for personal finance management, enabling users to track investments, expenses, transactions, and monitor net worth over time.  ## Key Features  - **Transaction Management**: Record and categorize financial transactions with support for various transaction types including purchases, sales, dividends, and transfers - **Portfolio Tracking**: Monitor investment holdings and performance across multiple accounts - **Asset Management**: Manage assets, asset pairs, and exchange rates for accurate portfolio valuation - **Account Management**: Organize finances across different account types with varying liquidity levels - **Net Worth Tracking**: Historical net worth calculations and trend analysis  ## Authentication  This API uses JWT (JSON Web Token) authentication. To access protected endpoints:  1. **Login**: POST `/api/auth` with username and password 2. **Authorization**: Include the JWT token in the `Authorization: Bearer <token>` header for all subsequent requests 3. **Token Format**: Bearer tokens are in JWT format with configurable expiration  ### Example Authentication Flow ```bash # Get JWT token curl -X POST /api/auth \\\\   -H \"Content-Type: application/json\" \\\\   -d \'{\"username\": \"your_username\", \"password\": \"your_password\"}\'  # Use token in requests curl -H \"Authorization: Bearer <your_jwt_token>\" \\\\   /api/users/{user_id}/accounts ```  # API Design Principles The API design _tries_ to follow the same design principles across all contracts.  ## Object relationships ### Identification Each entity has an identification, whether or not it is returned in response object is determined by the use case. - If we are querying a list of entities, the identification is always returned. - If we are querying a single entity, the is identification for the entity not returned in the response object, as it is used in query path. However, the identification for related entities is returned. - If we are creating a new entity using POST - the identification the entity and all its relationships is returned in response object. - If we are updating a single entity  the is identification for the entity not returned in the response object, as it is used in query path. However, the identification for related entities is returned.  ### Input data If we are querying an endpoint which has some object relationships, for input data (Request body, params or path), we provide only the `id` of the related object.   This is because in order to update or fetch something related, the assumption is that for the correct decision, the client mut have already up to date data about the related objects.  Example of this would be that if we want to update an asset to a different category, we would pass the category `id` and not the whole category object, as we would have known it before hand.  ### Response contracts For the relationships in response contracts, there are multiple approaches: - For responses which contain many objects with some kind of relationship, a lookup table is provided as part of the root response. For example, if we are querying a lot of arbitrary transactions, the response would contain a `metadata` object which would contain the `account` and `asset` lookup tables. This is to avoid duplication of the same object in the response. ```js GET /api/assets {     list: [         {             id: 1,             name: \"name\",             relationship: 5,         }     ],     lookup_tables: {         relationship: [                { id: 5, name: \"relationship_name\"}             ]         }     } } ``` - For queries, where only a single entity is returned without nested objects of array type, the relationship is expanded inplace. For example, if we query for a specific asset, the asset type would be returned as an object instead of the `id`. This is because the consumer could not know the necessary metadata beforehand and providing a lookup table for a single entity is not gud. ```js GET /api/assets/1 {     id: 1,     name: \"name\",     relationship: {         id: 5,         name: \"relationship_name\"     } } ``` - For queries where we are adding or updating data, we do not provide any lookup or expansion. The reason is the same as for input data - the client should have the necessary data to make the correct decision beforehand, so returning the same metadata is irrelevant. ```js POST /api/assets {     id: 1,     name: \"name\",     relationship: 5, } ``` - For queries that have recursion, lookup or expansion is not provided. This is to avoid ambiguity caused by recursion.  For example, if we query the asset entity, we get a list of related assets. If we were to expand the related assets, it would cause ambiguity for the client  as to how the rest of the objects are expanded. ```js GET /api/assets/1 {     id: 1,     name: \"name\",     related_asset: 2 } ```     
 *
 * The version of the OpenAPI document: 1.0.0
 * Contact: einaras.garbasauskas@gmail.com
 *
 * NOTE: This class is auto generated by OpenAPI Generator (https://openapi-generator.tech).
 * https://openapi-generator.tech
 * Do not edit the class manually.
 */


import type { Configuration } from './configuration';
import type { AxiosPromise, AxiosInstance, RawAxiosRequestConfig } from 'axios';
import globalAxios from 'axios';
// Some imports not used depending on template conditions
// @ts-ignore
import { DUMMY_BASE_URL, assertParamExists, setApiKeyToObject, setBasicAuthToObject, setBearerAuthToObject, setOAuthToObject, setSearchParams, serializeDataIfNeeded, toPathString, createRequestFunction } from './common';
import type { RequestArgs } from './base';
// @ts-ignore
import { BASE_PATH, COLLECTION_FORMATS, BaseAPI, RequiredError, operationServerMap } from './base';

/**
 * 
 * @export
 * @interface AccountAccountAccountTypeIdWithId
 */
export interface AccountAccountAccountTypeIdWithId {
    /**
     * 
     * @type {number}
     * @memberof AccountAccountAccountTypeIdWithId
     */
    'account_type': number;
    /**
     * Account name
     * @type {string}
     * @memberof AccountAccountAccountTypeIdWithId
     */
    'name': string;
    /**
     * 
     * @type {string}
     * @memberof AccountAccountAccountTypeIdWithId
     */
    'account_id': string;
}
/**
 * 
 * @export
 * @interface AccountCandidate
 */
export interface AccountCandidate {
    /**
     * 
     * @type {string}
     * @memberof AccountCandidate
     */
    'id': string;
    /**
     * 
     * @type {string}
     * @memberof AccountCandidate
     */
    'name': string;
}
/**
 * 
 * @export
 * @interface AccountFeesIdentifiableTransaction
 */
export interface AccountFeesIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AccountFeesIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AccountFeesIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AccountFeesIdentifiableTransaction
     */
    'transaction_id': string | null;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AccountFeesIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AccountFeesIdentifiableTransaction
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AccountFeesIdentifiableTransaction
     */
    'type': AccountFeesIdentifiableTransactionTypeEnum;
}

export const AccountFeesIdentifiableTransactionTypeEnum = {
    AccountFees: 'account_fees'
} as const;

export type AccountFeesIdentifiableTransactionTypeEnum = typeof AccountFeesIdentifiableTransactionTypeEnum[keyof typeof AccountFeesIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AccountFeesRequiredIdentifiableTransaction
 */
export interface AccountFeesRequiredIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AccountFeesRequiredIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AccountFeesRequiredIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AccountFeesRequiredIdentifiableTransaction
     */
    'transaction_id': string;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AccountFeesRequiredIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AccountFeesRequiredIdentifiableTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AccountFeesRequiredIdentifiableTransaction
     */
    'type': AccountFeesRequiredIdentifiableTransactionTypeEnum;
}

export const AccountFeesRequiredIdentifiableTransactionTypeEnum = {
    AccountFees: 'account_fees'
} as const;

export type AccountFeesRequiredIdentifiableTransactionTypeEnum = typeof AccountFeesRequiredIdentifiableTransactionTypeEnum[keyof typeof AccountFeesRequiredIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AccountFeesRequiredTransaction
 */
export interface AccountFeesRequiredTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AccountFeesRequiredTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AccountFeesRequiredTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AccountFeesRequiredTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AccountFeesRequiredTransaction
     */
    'type': AccountFeesRequiredTransactionTypeEnum;
}

export const AccountFeesRequiredTransactionTypeEnum = {
    AccountFees: 'account_fees'
} as const;

export type AccountFeesRequiredTransactionTypeEnum = typeof AccountFeesRequiredTransactionTypeEnum[keyof typeof AccountFeesRequiredTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AccountFeesTransactionInput
 */
export interface AccountFeesTransactionInput {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AccountFeesTransactionInput
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItem>}
     * @memberof AccountFeesTransactionInput
     */
    'fees'?: Array<TransactionFeeItem> | null;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof AccountFeesTransactionInput
     */
    'entry': TransactionEntry;
    /**
     * 
     * @type {string}
     * @memberof AccountFeesTransactionInput
     */
    'type': AccountFeesTransactionInputTypeEnum;
}

export const AccountFeesTransactionInputTypeEnum = {
    AccountFees: 'account_fees'
} as const;

export type AccountFeesTransactionInputTypeEnum = typeof AccountFeesTransactionInputTypeEnum[keyof typeof AccountFeesTransactionInputTypeEnum];

/**
 * 
 * @export
 * @interface AccountFeesTransactionWithEntryIds
 */
export interface AccountFeesTransactionWithEntryIds {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AccountFeesTransactionWithEntryIds
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AccountFeesTransactionWithEntryIds
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AccountFeesTransactionWithEntryIds
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AccountFeesTransactionWithEntryIds
     */
    'type': AccountFeesTransactionWithEntryIdsTypeEnum;
}

export const AccountFeesTransactionWithEntryIdsTypeEnum = {
    AccountFees: 'account_fees'
} as const;

export type AccountFeesTransactionWithEntryIdsTypeEnum = typeof AccountFeesTransactionWithEntryIdsTypeEnum[keyof typeof AccountFeesTransactionWithEntryIdsTypeEnum];

/**
 * 
 * @export
 * @interface AccountIdentifier
 */
export interface AccountIdentifier {
    /**
     * 
     * @type {AccountIdentifierKind}
     * @memberof AccountIdentifier
     */
    'kind': AccountIdentifierKind;
    /**
     * 
     * @type {string}
     * @memberof AccountIdentifier
     */
    'value': string;
}


/**
 * 
 * @export
 * @enum {string}
 */

export const AccountIdentifierKind = {
    CardLast4: 'card_last4',
    AccountNumber: 'account_number',
    Iban: 'iban'
} as const;

export type AccountIdentifierKind = typeof AccountIdentifierKind[keyof typeof AccountIdentifierKind];


/**
 * 
 * @export
 * @interface AccountMappingAnswer
 */
export interface AccountMappingAnswer {
    /**
     * 
     * @type {string}
     * @memberof AccountMappingAnswer
     */
    'account_id': string;
    /**
     * 
     * @type {string}
     * @memberof AccountMappingAnswer
     */
    'choice': AccountMappingAnswerChoiceEnum;
    /**
     * 
     * @type {string}
     * @memberof AccountMappingAnswer
     */
    'kind': AccountMappingAnswerKindEnum;
}

export const AccountMappingAnswerChoiceEnum = {
    Exclude: 'exclude'
} as const;

export type AccountMappingAnswerChoiceEnum = typeof AccountMappingAnswerChoiceEnum[keyof typeof AccountMappingAnswerChoiceEnum];
export const AccountMappingAnswerKindEnum = {
    AccountMapping: 'account_mapping'
} as const;

export type AccountMappingAnswerKindEnum = typeof AccountMappingAnswerKindEnum[keyof typeof AccountMappingAnswerKindEnum];

/**
 * @type AccountMappingAnswerChoice
 * @export
 */
export type AccountMappingAnswerChoice = AccountMappingAnswerChoiceOneOf | SharedObject;

/**
 * 
 * @export
 * @interface AccountMappingAnswerChoiceOneOf
 */
export interface AccountMappingAnswerChoiceOneOf {
    /**
     * 
     * @type {string}
     * @memberof AccountMappingAnswerChoiceOneOf
     */
    'account_id': string;
    /**
     * 
     * @type {string}
     * @memberof AccountMappingAnswerChoiceOneOf
     */
    'choice': AccountMappingAnswerChoiceOneOfChoiceEnum;
}

export const AccountMappingAnswerChoiceOneOfChoiceEnum = {
    Map: 'map'
} as const;

export type AccountMappingAnswerChoiceOneOfChoiceEnum = typeof AccountMappingAnswerChoiceOneOfChoiceEnum[keyof typeof AccountMappingAnswerChoiceOneOfChoiceEnum];

/**
 * 
 * @export
 * @interface AccountMappingAsk
 */
export interface AccountMappingAsk {
    /**
     * 
     * @type {boolean}
     * @memberof AccountMappingAsk
     */
    'answer_covers_all_sources': boolean;
    /**
     * 
     * @type {string}
     * @memberof AccountMappingAsk
     */
    'ask_key': string;
    /**
     * 
     * @type {Array<AccountCandidate>}
     * @memberof AccountMappingAsk
     */
    'candidates': Array<AccountCandidate>;
    /**
     * 
     * @type {Array<ImportAskChoice>}
     * @memberof AccountMappingAsk
     */
    'choices': Array<ImportAskChoice>;
    /**
     * 
     * @type {string}
     * @memberof AccountMappingAsk
     */
    'kind': AccountMappingAskKindEnum;
    /**
     * 
     * @type {string}
     * @memberof AccountMappingAsk
     */
    'raw_account': string;
    /**
     * 
     * @type {string}
     * @memberof AccountMappingAsk
     */
    'source_id': string;
}

export const AccountMappingAskKindEnum = {
    AccountMapping: 'account_mapping'
} as const;

export type AccountMappingAskKindEnum = typeof AccountMappingAskKindEnum[keyof typeof AccountMappingAskKindEnum];

/**
 * 
 * @export
 * @interface AccountMetadataLookupTables
 */
export interface AccountMetadataLookupTables {
    /**
     * 
     * @type {Array<AccountType>}
     * @memberof AccountMetadataLookupTables
     */
    'account_liquidity_types': Array<AccountType>;
    /**
     * 
     * @type {Array<AccountType>}
     * @memberof AccountMetadataLookupTables
     */
    'account_types': Array<AccountType>;
    /**
     * 
     * @type {Array<AssetAssetRequiredAssetTypeIdWithId>}
     * @memberof AccountMetadataLookupTables
     */
    'assets': Array<AssetAssetRequiredAssetTypeIdWithId>;
}
/**
 * 
 * @export
 * @interface AccountTransactionsPage
 */
export interface AccountTransactionsPage {
    /**
     * The lookup tables for the results
     * @type {MetadataLookupTables}
     * @memberof AccountTransactionsPage
     */
    'lookup_tables': MetadataLookupTables;
    /**
     * One page of results
     * @type {Array<RequiredIdentifiableTransaction>}
     * @memberof AccountTransactionsPage
     */
    'results': Array<RequiredIdentifiableTransaction>;
    /**
     * The total number of results available
     * @type {number}
     * @memberof AccountTransactionsPage
     */
    'total_results': number;
}
/**
 * 
 * @export
 * @interface AccountType
 */
export interface AccountType {
    /**
     * The id of the Account type
     * @type {number}
     * @memberof AccountType
     */
    'id': number;
    /**
     * The name of the Account type
     * @type {string}
     * @memberof AccountType
     */
    'name': string;
}
/**
 * 
 * @export
 * @interface AddAccountResponse
 */
export interface AddAccountResponse {
    /**
     * 
     * @type {number}
     * @memberof AddAccountResponse
     */
    'account_type': number;
    /**
     * Account name
     * @type {string}
     * @memberof AddAccountResponse
     */
    'name': string;
    /**
     * 
     * @type {string}
     * @memberof AddAccountResponse
     */
    'account_id': string;
    /**
     * 
     * @type {Array<AccountIdentifier>}
     * @memberof AddAccountResponse
     */
    'identifiers'?: Array<AccountIdentifier>;
    /**
     * 
     * @type {number}
     * @memberof AddAccountResponse
     */
    'liquidity_type': number;
    /**
     * Ownership share. Must be > 0 and <= 1.
     * @type {number}
     * @memberof AddAccountResponse
     */
    'ownership_share': number;
}
/**
 * 
 * @export
 * @interface AddAssetPairRatesRequest
 */
export interface AddAssetPairRatesRequest {
    /**
     * 
     * @type {Array<AssetRate>}
     * @memberof AddAssetPairRatesRequest
     */
    'rates': Array<AssetRate>;
}
/**
 * 
 * @export
 * @interface AddAssetPairRequest
 */
export interface AddAssetPairRequest {
    /**
     * 
     * @type {number}
     * @memberof AddAssetPairRequest
     */
    'reference_id': number;
}
/**
 * 
 * @export
 * @interface AddAssetPairResponse
 */
export interface AddAssetPairResponse {
    /**
     * 
     * @type {number}
     * @memberof AddAssetPairResponse
     */
    'main_asset_id': number;
    /**
     * 
     * @type {AssetPairMetadata}
     * @memberof AddAssetPairResponse
     */
    'metadata'?: AssetPairMetadata | null;
    /**
     * 
     * @type {number}
     * @memberof AddAssetPairResponse
     */
    'reference_asset_id': number;
    /**
     * 
     * @type {UserAssetPairMetadata}
     * @memberof AddAssetPairResponse
     */
    'user_metadata'?: UserAssetPairMetadata | null;
}
/**
 * 
 * @export
 * @interface AddAssetRequest
 */
export interface AddAssetRequest {
    /**
     * 
     * @type {number}
     * @memberof AddAssetRequest
     */
    'asset_type': number;
    /**
     * Full name of the asset
     * @type {string}
     * @memberof AddAssetRequest
     */
    'name': string;
    /**
     * Short letter abbreviation of the asset
     * @type {string}
     * @memberof AddAssetRequest
     */
    'ticker': string;
    /**
     * The id of an asset to which this asset is usually exchanged to.
     * @type {number}
     * @memberof AddAssetRequest
     */
    'base_asset_id': number;
}
/**
 * 
 * @export
 * @interface AddAssetResponse
 */
export interface AddAssetResponse {
    /**
     * 
     * @type {number}
     * @memberof AddAssetResponse
     */
    'asset_type': number;
    /**
     * Full name of the asset
     * @type {string}
     * @memberof AddAssetResponse
     */
    'name': string;
    /**
     * Short letter abbreviation of the asset
     * @type {string}
     * @memberof AddAssetResponse
     */
    'ticker': string;
    /**
     * 
     * @type {number}
     * @memberof AddAssetResponse
     */
    'asset_id': number;
    /**
     * The id of an asset to which this asset is usually exchanged to.
     * @type {number}
     * @memberof AddAssetResponse
     */
    'base_asset_id': number;
}
/**
 * 
 * @export
 * @interface AddIndividualTransactionRequest
 */
export interface AddIndividualTransactionRequest {
    /**
     * Individual transaction to be added
     * @type {TransactionInput}
     * @memberof AddIndividualTransactionRequest
     */
    'transaction': TransactionInput;
}
/**
 * 
 * @export
 * @interface AddIndividualTransactionResponse
 */
export interface AddIndividualTransactionResponse {
    /**
     * 
     * @type {RequiredIdentifiableTransaction}
     * @memberof AddIndividualTransactionResponse
     */
    'transaction': RequiredIdentifiableTransaction;
}
/**
 * 
 * @export
 * @interface AddTransactionGroupResponse
 */
export interface AddTransactionGroupResponse {
    /**
     * 
     * @type {Array<AccountAccountAccountTypeIdWithId>}
     * @memberof AddTransactionGroupResponse
     */
    'accounts': Array<AccountAccountAccountTypeIdWithId>;
    /**
     * 
     * @type {Array<AssetAssetRequiredAssetTypeIdWithId>}
     * @memberof AddTransactionGroupResponse
     */
    'assets': Array<AssetAssetRequiredAssetTypeIdWithId>;
    /**
     * 
     * @type {Array<CategoryRequiredCategoryTypeIdWithId>}
     * @memberof AddTransactionGroupResponse
     */
    'categories'?: Array<CategoryRequiredCategoryTypeIdWithId>;
    /**
     * 
     * @type {TransactionGroupTransactionGroupIdTransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntriesAndId}
     * @memberof AddTransactionGroupResponse
     */
    'group': TransactionGroupTransactionGroupIdTransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntriesAndId;
}
/**
 * 
 * @export
 * @interface AddUser
 */
export interface AddUser {
    /**
     * User password. Must be between 8 and 200 characters. Whitespace is preserved.  **Deserialize-only** — this type intentionally does not implement `Serialize` to prevent raw passwords from being accidentally exposed in API responses or logs.
     * @type {string}
     * @memberof AddUser
     */
    'password': string;
    /**
     * Username
     * @type {string}
     * @memberof AddUser
     */
    'username': string;
}
/**
 * 
 * @export
 * @interface AiError
 */
export interface AiError {
    /**
     * 
     * @type {string}
     * @memberof AiError
     */
    'kind': string;
    /**
     * 
     * @type {number}
     * @memberof AiError
     */
    'max_turns'?: number | null;
    /**
     * 
     * @type {string}
     * @memberof AiError
     */
    'message': string;
    /**
     * 
     * @type {string}
     * @memberof AiError
     */
    'reset_at'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof AiError
     */
    'scope'?: string | null;
}
/**
 * 
 * @export
 * @interface AiUsageMetric
 */
export interface AiUsageMetric {
    /**
     * 
     * @type {number}
     * @memberof AiUsageMetric
     */
    'limit': number;
    /**
     * 
     * @type {number}
     * @memberof AiUsageMetric
     */
    'used': number;
}
/**
 * 
 * @export
 * @interface AiUsageResponse
 */
export interface AiUsageResponse {
    /**
     * 
     * @type {AiUsageWindow}
     * @memberof AiUsageResponse
     */
    'hourly': AiUsageWindow;
    /**
     * 
     * @type {AiUsageWindow}
     * @memberof AiUsageResponse
     */
    'monthly': AiUsageWindow;
}
/**
 * 
 * @export
 * @interface AiUsageWindow
 */
export interface AiUsageWindow {
    /**
     * 
     * @type {AiUsageMetric}
     * @memberof AiUsageWindow
     */
    'input': AiUsageMetric;
    /**
     * 
     * @type {AiUsageMetric}
     * @memberof AiUsageWindow
     */
    'output': AiUsageMetric;
    /**
     * 
     * @type {string}
     * @memberof AiUsageWindow
     */
    'reset_at': string;
}
/**
 * 
 * @export
 * @interface ApiErrorResponse
 */
export interface ApiErrorResponse {
    /**
     * 
     * @type {object}
     * @memberof ApiErrorResponse
     */
    'details'?: object | null;
    /**
     * 
     * @type {ErrorType}
     * @memberof ApiErrorResponse
     */
    'error_type': ErrorType;
    /**
     * 
     * @type {Array<FieldError>}
     * @memberof ApiErrorResponse
     */
    'errors': Array<FieldError>;
    /**
     * 
     * @type {string}
     * @memberof ApiErrorResponse
     */
    'message': string;
    /**
     * 
     * @type {string}
     * @memberof ApiErrorResponse
     */
    'stack_trace'?: string | null;
}


/**
 * 
 * @export
 * @interface ApplyImportSessionRequest
 */
export interface ApplyImportSessionRequest {
    /**
     * The `fingerprint` of the items the user reviewed.
     * @type {string}
     * @memberof ApplyImportSessionRequest
     */
    'fingerprint': string;
}
/**
 * 
 * @export
 * @interface Aspsp
 */
export interface Aspsp {
    /**
     * 
     * @type {string}
     * @memberof Aspsp
     */
    'country': string;
    /**
     * 
     * @type {string}
     * @memberof Aspsp
     */
    'name': string;
}
/**
 * 
 * @export
 * @interface AssetAssetRequiredAssetTypeIdWithId
 */
export interface AssetAssetRequiredAssetTypeIdWithId {
    /**
     * 
     * @type {number}
     * @memberof AssetAssetRequiredAssetTypeIdWithId
     */
    'asset_type': number;
    /**
     * Full name of the asset
     * @type {string}
     * @memberof AssetAssetRequiredAssetTypeIdWithId
     */
    'name': string;
    /**
     * Short letter abbreviation of the asset
     * @type {string}
     * @memberof AssetAssetRequiredAssetTypeIdWithId
     */
    'ticker': string;
    /**
     * 
     * @type {number}
     * @memberof AssetAssetRequiredAssetTypeIdWithId
     */
    'asset_id': number;
}
/**
 * 
 * @export
 * @interface AssetBalanceTransferIdentifiableTransaction
 */
export interface AssetBalanceTransferIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetBalanceTransferIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AssetBalanceTransferIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AssetBalanceTransferIdentifiableTransaction
     */
    'transaction_id': string | null;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AssetBalanceTransferIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetBalanceTransferIdentifiableTransaction
     */
    'incoming_change': TransactionEntryWithEntryId;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetBalanceTransferIdentifiableTransaction
     */
    'outgoing_change': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetBalanceTransferIdentifiableTransaction
     */
    'type': AssetBalanceTransferIdentifiableTransactionTypeEnum;
}

export const AssetBalanceTransferIdentifiableTransactionTypeEnum = {
    AssetBalanceTransfer: 'asset_balance_transfer'
} as const;

export type AssetBalanceTransferIdentifiableTransactionTypeEnum = typeof AssetBalanceTransferIdentifiableTransactionTypeEnum[keyof typeof AssetBalanceTransferIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetBalanceTransferRequiredIdentifiableTransaction
 */
export interface AssetBalanceTransferRequiredIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetBalanceTransferRequiredIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AssetBalanceTransferRequiredIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AssetBalanceTransferRequiredIdentifiableTransaction
     */
    'transaction_id': string;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AssetBalanceTransferRequiredIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetBalanceTransferRequiredIdentifiableTransaction
     */
    'incoming_change': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetBalanceTransferRequiredIdentifiableTransaction
     */
    'outgoing_change': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetBalanceTransferRequiredIdentifiableTransaction
     */
    'type': AssetBalanceTransferRequiredIdentifiableTransactionTypeEnum;
}

export const AssetBalanceTransferRequiredIdentifiableTransactionTypeEnum = {
    AssetBalanceTransfer: 'asset_balance_transfer'
} as const;

export type AssetBalanceTransferRequiredIdentifiableTransactionTypeEnum = typeof AssetBalanceTransferRequiredIdentifiableTransactionTypeEnum[keyof typeof AssetBalanceTransferRequiredIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetBalanceTransferRequiredTransaction
 */
export interface AssetBalanceTransferRequiredTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetBalanceTransferRequiredTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AssetBalanceTransferRequiredTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetBalanceTransferRequiredTransaction
     */
    'incoming_change': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetBalanceTransferRequiredTransaction
     */
    'outgoing_change': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetBalanceTransferRequiredTransaction
     */
    'type': AssetBalanceTransferRequiredTransactionTypeEnum;
}

export const AssetBalanceTransferRequiredTransactionTypeEnum = {
    AssetBalanceTransfer: 'asset_balance_transfer'
} as const;

export type AssetBalanceTransferRequiredTransactionTypeEnum = typeof AssetBalanceTransferRequiredTransactionTypeEnum[keyof typeof AssetBalanceTransferRequiredTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetBalanceTransferTransactionInput
 */
export interface AssetBalanceTransferTransactionInput {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetBalanceTransferTransactionInput
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItem>}
     * @memberof AssetBalanceTransferTransactionInput
     */
    'fees'?: Array<TransactionFeeItem> | null;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof AssetBalanceTransferTransactionInput
     */
    'incoming_change': TransactionEntry;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof AssetBalanceTransferTransactionInput
     */
    'outgoing_change': TransactionEntry;
    /**
     * 
     * @type {string}
     * @memberof AssetBalanceTransferTransactionInput
     */
    'type': AssetBalanceTransferTransactionInputTypeEnum;
}

export const AssetBalanceTransferTransactionInputTypeEnum = {
    AssetBalanceTransfer: 'asset_balance_transfer'
} as const;

export type AssetBalanceTransferTransactionInputTypeEnum = typeof AssetBalanceTransferTransactionInputTypeEnum[keyof typeof AssetBalanceTransferTransactionInputTypeEnum];

/**
 * 
 * @export
 * @interface AssetBalanceTransferTransactionWithEntryIds
 */
export interface AssetBalanceTransferTransactionWithEntryIds {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetBalanceTransferTransactionWithEntryIds
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AssetBalanceTransferTransactionWithEntryIds
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetBalanceTransferTransactionWithEntryIds
     */
    'incoming_change': TransactionEntryWithEntryId;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetBalanceTransferTransactionWithEntryIds
     */
    'outgoing_change': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetBalanceTransferTransactionWithEntryIds
     */
    'type': AssetBalanceTransferTransactionWithEntryIdsTypeEnum;
}

export const AssetBalanceTransferTransactionWithEntryIdsTypeEnum = {
    AssetBalanceTransfer: 'asset_balance_transfer'
} as const;

export type AssetBalanceTransferTransactionWithEntryIdsTypeEnum = typeof AssetBalanceTransferTransactionWithEntryIdsTypeEnum[keyof typeof AssetBalanceTransferTransactionWithEntryIdsTypeEnum];

/**
 * 
 * @export
 * @interface AssetCandidate
 */
export interface AssetCandidate {
    /**
     * 
     * @type {number}
     * @memberof AssetCandidate
     */
    'id': number;
    /**
     * 
     * @type {string}
     * @memberof AssetCandidate
     */
    'name': string;
    /**
     * 
     * @type {string}
     * @memberof AssetCandidate
     */
    'ticker': string;
}
/**
 * 
 * @export
 * @interface AssetDividendIdentifiableTransaction
 */
export interface AssetDividendIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetDividendIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AssetDividendIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AssetDividendIdentifiableTransaction
     */
    'transaction_id': string | null;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AssetDividendIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetDividendIdentifiableTransaction
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetDividendIdentifiableTransaction
     */
    'type': AssetDividendIdentifiableTransactionTypeEnum;
}

export const AssetDividendIdentifiableTransactionTypeEnum = {
    AssetDividend: 'asset_dividend'
} as const;

export type AssetDividendIdentifiableTransactionTypeEnum = typeof AssetDividendIdentifiableTransactionTypeEnum[keyof typeof AssetDividendIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetDividendRequiredIdentifiableTransaction
 */
export interface AssetDividendRequiredIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetDividendRequiredIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AssetDividendRequiredIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AssetDividendRequiredIdentifiableTransaction
     */
    'transaction_id': string;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AssetDividendRequiredIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetDividendRequiredIdentifiableTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetDividendRequiredIdentifiableTransaction
     */
    'type': AssetDividendRequiredIdentifiableTransactionTypeEnum;
}

export const AssetDividendRequiredIdentifiableTransactionTypeEnum = {
    AssetDividend: 'asset_dividend'
} as const;

export type AssetDividendRequiredIdentifiableTransactionTypeEnum = typeof AssetDividendRequiredIdentifiableTransactionTypeEnum[keyof typeof AssetDividendRequiredIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetDividendRequiredTransaction
 */
export interface AssetDividendRequiredTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetDividendRequiredTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AssetDividendRequiredTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetDividendRequiredTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetDividendRequiredTransaction
     */
    'type': AssetDividendRequiredTransactionTypeEnum;
}

export const AssetDividendRequiredTransactionTypeEnum = {
    AssetDividend: 'asset_dividend'
} as const;

export type AssetDividendRequiredTransactionTypeEnum = typeof AssetDividendRequiredTransactionTypeEnum[keyof typeof AssetDividendRequiredTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetDividendTransactionInput
 */
export interface AssetDividendTransactionInput {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetDividendTransactionInput
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItem>}
     * @memberof AssetDividendTransactionInput
     */
    'fees'?: Array<TransactionFeeItem> | null;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof AssetDividendTransactionInput
     */
    'entry': TransactionEntry;
    /**
     * 
     * @type {string}
     * @memberof AssetDividendTransactionInput
     */
    'type': AssetDividendTransactionInputTypeEnum;
}

export const AssetDividendTransactionInputTypeEnum = {
    AssetDividend: 'asset_dividend'
} as const;

export type AssetDividendTransactionInputTypeEnum = typeof AssetDividendTransactionInputTypeEnum[keyof typeof AssetDividendTransactionInputTypeEnum];

/**
 * 
 * @export
 * @interface AssetDividendTransactionWithEntryIds
 */
export interface AssetDividendTransactionWithEntryIds {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetDividendTransactionWithEntryIds
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AssetDividendTransactionWithEntryIds
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetDividendTransactionWithEntryIds
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetDividendTransactionWithEntryIds
     */
    'type': AssetDividendTransactionWithEntryIdsTypeEnum;
}

export const AssetDividendTransactionWithEntryIdsTypeEnum = {
    AssetDividend: 'asset_dividend'
} as const;

export type AssetDividendTransactionWithEntryIdsTypeEnum = typeof AssetDividendTransactionWithEntryIdsTypeEnum[keyof typeof AssetDividendTransactionWithEntryIdsTypeEnum];

/**
 * 
 * @export
 * @interface AssetIdentifiableAssetType
 */
export interface AssetIdentifiableAssetType {
    /**
     * 
     * @type {AssetType}
     * @memberof AssetIdentifiableAssetType
     */
    'asset_type': AssetType;
    /**
     * Full name of the asset
     * @type {string}
     * @memberof AssetIdentifiableAssetType
     */
    'name': string;
    /**
     * Short letter abbreviation of the asset
     * @type {string}
     * @memberof AssetIdentifiableAssetType
     */
    'ticker': string;
}
/**
 * 
 * @export
 * @interface AssetLookupTables
 */
export interface AssetLookupTables {
    /**
     * 
     * @type {Array<AssetType>}
     * @memberof AssetLookupTables
     */
    'asset_types': Array<AssetType>;
}
/**
 * 
 * @export
 * @interface AssetMappingAnswer
 */
export interface AssetMappingAnswer {
    /**
     * 
     * @type {number}
     * @memberof AssetMappingAnswer
     */
    'asset_id': number;
    /**
     * 
     * @type {string}
     * @memberof AssetMappingAnswer
     */
    'choice': AssetMappingAnswerChoiceEnum;
    /**
     * 
     * @type {string}
     * @memberof AssetMappingAnswer
     */
    'kind': AssetMappingAnswerKindEnum;
}

export const AssetMappingAnswerChoiceEnum = {
    Exclude: 'exclude'
} as const;

export type AssetMappingAnswerChoiceEnum = typeof AssetMappingAnswerChoiceEnum[keyof typeof AssetMappingAnswerChoiceEnum];
export const AssetMappingAnswerKindEnum = {
    AssetMapping: 'asset_mapping'
} as const;

export type AssetMappingAnswerKindEnum = typeof AssetMappingAnswerKindEnum[keyof typeof AssetMappingAnswerKindEnum];

/**
 * @type AssetMappingAnswerChoice
 * @export
 */
export type AssetMappingAnswerChoice = AssetMappingAnswerChoiceOneOf | SharedObject;

/**
 * 
 * @export
 * @interface AssetMappingAnswerChoiceOneOf
 */
export interface AssetMappingAnswerChoiceOneOf {
    /**
     * 
     * @type {number}
     * @memberof AssetMappingAnswerChoiceOneOf
     */
    'asset_id': number;
    /**
     * 
     * @type {string}
     * @memberof AssetMappingAnswerChoiceOneOf
     */
    'choice': AssetMappingAnswerChoiceOneOfChoiceEnum;
}

export const AssetMappingAnswerChoiceOneOfChoiceEnum = {
    Map: 'map'
} as const;

export type AssetMappingAnswerChoiceOneOfChoiceEnum = typeof AssetMappingAnswerChoiceOneOfChoiceEnum[keyof typeof AssetMappingAnswerChoiceOneOfChoiceEnum];

/**
 * 
 * @export
 * @interface AssetMappingAsk
 */
export interface AssetMappingAsk {
    /**
     * 
     * @type {string}
     * @memberof AssetMappingAsk
     */
    'ask_key': string;
    /**
     * 
     * @type {Array<AssetCandidate>}
     * @memberof AssetMappingAsk
     */
    'candidates': Array<AssetCandidate>;
    /**
     * 
     * @type {Array<ImportAskChoice>}
     * @memberof AssetMappingAsk
     */
    'choices': Array<ImportAskChoice>;
    /**
     * 
     * @type {string}
     * @memberof AssetMappingAsk
     */
    'kind': AssetMappingAskKindEnum;
    /**
     * 
     * @type {string}
     * @memberof AssetMappingAsk
     */
    'raw': string;
}

export const AssetMappingAskKindEnum = {
    AssetMapping: 'asset_mapping'
} as const;

export type AssetMappingAskKindEnum = typeof AssetMappingAskKindEnum[keyof typeof AssetMappingAskKindEnum];

/**
 * 
 * @export
 * @interface AssetPairInfo
 */
export interface AssetPairInfo {
    /**
     * 
     * @type {number}
     * @memberof AssetPairInfo
     */
    'asset_id': number;
    /**
     * 
     * @type {string}
     * @memberof AssetPairInfo
     */
    'name': string;
    /**
     * 
     * @type {string}
     * @memberof AssetPairInfo
     */
    'ticker': string;
}
/**
 * 
 * @export
 * @interface AssetPairMetadata
 */
export interface AssetPairMetadata {
    /**
     * 
     * @type {number}
     * @memberof AssetPairMetadata
     */
    'last_updated': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPairMetadata
     */
    'latest_rate': number;
}
/**
 * 
 * @export
 * @interface AssetPortfolio
 */
export interface AssetPortfolio {
    /**
     * 
     * @type {string}
     * @memberof AssetPortfolio
     */
    'account_id': string;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolio
     */
    'asset_id': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolio
     */
    'cash_dividends': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolio
     */
    'market_value': number;
    /**
     * 
     * @type {Array<AssetPortfolioPosition>}
     * @memberof AssetPortfolio
     */
    'positions': Array<AssetPortfolioPosition>;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolio
     */
    'realized_gains': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolio
     */
    'remaining_units': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolio
     */
    'total_cost_basis': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolio
     */
    'total_fees': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolio
     */
    'total_gains': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolio
     */
    'total_units': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolio
     */
    'unit_cost_basis': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolio
     */
    'unrealized_gains': number;
}
/**
 * 
 * @export
 * @interface AssetPortfolioPosition
 */
export interface AssetPortfolioPosition {
    /**
     * 
     * @type {string}
     * @memberof AssetPortfolioPosition
     */
    'add_date': string;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolioPosition
     */
    'add_price': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolioPosition
     */
    'amount_left': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolioPosition
     */
    'amount_sold': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolioPosition
     */
    'fees': number;
    /**
     * 
     * @type {boolean}
     * @memberof AssetPortfolioPosition
     */
    'is_dividend': boolean;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolioPosition
     */
    'quantity_added': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolioPosition
     */
    'realized_gains': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolioPosition
     */
    'sale_proceeds': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolioPosition
     */
    'total_cost_basis': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolioPosition
     */
    'total_gains': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolioPosition
     */
    'unit_cost_basis': number;
    /**
     * 
     * @type {number}
     * @memberof AssetPortfolioPosition
     */
    'unrealized_gains': number;
}
/**
 * 
 * @export
 * @interface AssetPurchaseIdentifiableTransaction
 */
export interface AssetPurchaseIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetPurchaseIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AssetPurchaseIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AssetPurchaseIdentifiableTransaction
     */
    'transaction_id': string | null;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AssetPurchaseIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetPurchaseIdentifiableTransaction
     */
    'cash_outgoings_change': TransactionEntryWithEntryId;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetPurchaseIdentifiableTransaction
     */
    'purchase_change': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetPurchaseIdentifiableTransaction
     */
    'type': AssetPurchaseIdentifiableTransactionTypeEnum;
}

export const AssetPurchaseIdentifiableTransactionTypeEnum = {
    AssetPurchase: 'asset_purchase'
} as const;

export type AssetPurchaseIdentifiableTransactionTypeEnum = typeof AssetPurchaseIdentifiableTransactionTypeEnum[keyof typeof AssetPurchaseIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetPurchaseRequiredIdentifiableTransaction
 */
export interface AssetPurchaseRequiredIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetPurchaseRequiredIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AssetPurchaseRequiredIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AssetPurchaseRequiredIdentifiableTransaction
     */
    'transaction_id': string;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AssetPurchaseRequiredIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetPurchaseRequiredIdentifiableTransaction
     */
    'cash_outgoings_change': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetPurchaseRequiredIdentifiableTransaction
     */
    'purchase_change': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetPurchaseRequiredIdentifiableTransaction
     */
    'type': AssetPurchaseRequiredIdentifiableTransactionTypeEnum;
}

export const AssetPurchaseRequiredIdentifiableTransactionTypeEnum = {
    AssetPurchase: 'asset_purchase'
} as const;

export type AssetPurchaseRequiredIdentifiableTransactionTypeEnum = typeof AssetPurchaseRequiredIdentifiableTransactionTypeEnum[keyof typeof AssetPurchaseRequiredIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetPurchaseRequiredTransaction
 */
export interface AssetPurchaseRequiredTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetPurchaseRequiredTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AssetPurchaseRequiredTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetPurchaseRequiredTransaction
     */
    'cash_outgoings_change': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetPurchaseRequiredTransaction
     */
    'purchase_change': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetPurchaseRequiredTransaction
     */
    'type': AssetPurchaseRequiredTransactionTypeEnum;
}

export const AssetPurchaseRequiredTransactionTypeEnum = {
    AssetPurchase: 'asset_purchase'
} as const;

export type AssetPurchaseRequiredTransactionTypeEnum = typeof AssetPurchaseRequiredTransactionTypeEnum[keyof typeof AssetPurchaseRequiredTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetPurchaseTransactionInput
 */
export interface AssetPurchaseTransactionInput {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetPurchaseTransactionInput
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItem>}
     * @memberof AssetPurchaseTransactionInput
     */
    'fees'?: Array<TransactionFeeItem> | null;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof AssetPurchaseTransactionInput
     */
    'cash_outgoings_change': TransactionEntry;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof AssetPurchaseTransactionInput
     */
    'purchase_change': TransactionEntry;
    /**
     * 
     * @type {string}
     * @memberof AssetPurchaseTransactionInput
     */
    'type': AssetPurchaseTransactionInputTypeEnum;
}

export const AssetPurchaseTransactionInputTypeEnum = {
    AssetPurchase: 'asset_purchase'
} as const;

export type AssetPurchaseTransactionInputTypeEnum = typeof AssetPurchaseTransactionInputTypeEnum[keyof typeof AssetPurchaseTransactionInputTypeEnum];

/**
 * 
 * @export
 * @interface AssetPurchaseTransactionWithEntryIds
 */
export interface AssetPurchaseTransactionWithEntryIds {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetPurchaseTransactionWithEntryIds
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AssetPurchaseTransactionWithEntryIds
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetPurchaseTransactionWithEntryIds
     */
    'cash_outgoings_change': TransactionEntryWithEntryId;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetPurchaseTransactionWithEntryIds
     */
    'purchase_change': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetPurchaseTransactionWithEntryIds
     */
    'type': AssetPurchaseTransactionWithEntryIdsTypeEnum;
}

export const AssetPurchaseTransactionWithEntryIdsTypeEnum = {
    AssetPurchase: 'asset_purchase'
} as const;

export type AssetPurchaseTransactionWithEntryIdsTypeEnum = typeof AssetPurchaseTransactionWithEntryIdsTypeEnum[keyof typeof AssetPurchaseTransactionWithEntryIdsTypeEnum];

/**
 * 
 * @export
 * @interface AssetRate
 */
export interface AssetRate {
    /**
     * 
     * @type {number}
     * @memberof AssetRate
     */
    'date': number;
    /**
     * Positive rate (e.g. exchange rate). Must be strictly greater than zero.
     * @type {number}
     * @memberof AssetRate
     */
    'rate': number;
}
/**
 * 
 * @export
 * @interface AssetSaleIdentifiableTransaction
 */
export interface AssetSaleIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetSaleIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AssetSaleIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AssetSaleIdentifiableTransaction
     */
    'transaction_id': string | null;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AssetSaleIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetSaleIdentifiableTransaction
     */
    'proceeds_entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetSaleIdentifiableTransaction
     */
    'sale_entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetSaleIdentifiableTransaction
     */
    'type': AssetSaleIdentifiableTransactionTypeEnum;
}

export const AssetSaleIdentifiableTransactionTypeEnum = {
    AssetSale: 'asset_sale'
} as const;

export type AssetSaleIdentifiableTransactionTypeEnum = typeof AssetSaleIdentifiableTransactionTypeEnum[keyof typeof AssetSaleIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetSaleRequiredIdentifiableTransaction
 */
export interface AssetSaleRequiredIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetSaleRequiredIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AssetSaleRequiredIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AssetSaleRequiredIdentifiableTransaction
     */
    'transaction_id': string;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AssetSaleRequiredIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetSaleRequiredIdentifiableTransaction
     */
    'proceeds_entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetSaleRequiredIdentifiableTransaction
     */
    'sale_entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetSaleRequiredIdentifiableTransaction
     */
    'type': AssetSaleRequiredIdentifiableTransactionTypeEnum;
}

export const AssetSaleRequiredIdentifiableTransactionTypeEnum = {
    AssetSale: 'asset_sale'
} as const;

export type AssetSaleRequiredIdentifiableTransactionTypeEnum = typeof AssetSaleRequiredIdentifiableTransactionTypeEnum[keyof typeof AssetSaleRequiredIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetSaleRequiredTransaction
 */
export interface AssetSaleRequiredTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetSaleRequiredTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AssetSaleRequiredTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetSaleRequiredTransaction
     */
    'proceeds_entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetSaleRequiredTransaction
     */
    'sale_entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetSaleRequiredTransaction
     */
    'type': AssetSaleRequiredTransactionTypeEnum;
}

export const AssetSaleRequiredTransactionTypeEnum = {
    AssetSale: 'asset_sale'
} as const;

export type AssetSaleRequiredTransactionTypeEnum = typeof AssetSaleRequiredTransactionTypeEnum[keyof typeof AssetSaleRequiredTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetSaleTransactionInput
 */
export interface AssetSaleTransactionInput {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetSaleTransactionInput
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItem>}
     * @memberof AssetSaleTransactionInput
     */
    'fees'?: Array<TransactionFeeItem> | null;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof AssetSaleTransactionInput
     */
    'proceeds_entry': TransactionEntry;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof AssetSaleTransactionInput
     */
    'sale_entry': TransactionEntry;
    /**
     * 
     * @type {string}
     * @memberof AssetSaleTransactionInput
     */
    'type': AssetSaleTransactionInputTypeEnum;
}

export const AssetSaleTransactionInputTypeEnum = {
    AssetSale: 'asset_sale'
} as const;

export type AssetSaleTransactionInputTypeEnum = typeof AssetSaleTransactionInputTypeEnum[keyof typeof AssetSaleTransactionInputTypeEnum];

/**
 * 
 * @export
 * @interface AssetSaleTransactionWithEntryIds
 */
export interface AssetSaleTransactionWithEntryIds {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetSaleTransactionWithEntryIds
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AssetSaleTransactionWithEntryIds
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetSaleTransactionWithEntryIds
     */
    'proceeds_entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetSaleTransactionWithEntryIds
     */
    'sale_entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetSaleTransactionWithEntryIds
     */
    'type': AssetSaleTransactionWithEntryIdsTypeEnum;
}

export const AssetSaleTransactionWithEntryIdsTypeEnum = {
    AssetSale: 'asset_sale'
} as const;

export type AssetSaleTransactionWithEntryIdsTypeEnum = typeof AssetSaleTransactionWithEntryIdsTypeEnum[keyof typeof AssetSaleTransactionWithEntryIdsTypeEnum];

/**
 * 
 * @export
 * @interface AssetTradeIdentifiableTransaction
 */
export interface AssetTradeIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTradeIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AssetTradeIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AssetTradeIdentifiableTransaction
     */
    'transaction_id': string | null;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AssetTradeIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetTradeIdentifiableTransaction
     */
    'incoming_entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetTradeIdentifiableTransaction
     */
    'outgoing_entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetTradeIdentifiableTransaction
     */
    'type': AssetTradeIdentifiableTransactionTypeEnum;
}

export const AssetTradeIdentifiableTransactionTypeEnum = {
    AssetTrade: 'asset_trade'
} as const;

export type AssetTradeIdentifiableTransactionTypeEnum = typeof AssetTradeIdentifiableTransactionTypeEnum[keyof typeof AssetTradeIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetTradeRequiredIdentifiableTransaction
 */
export interface AssetTradeRequiredIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTradeRequiredIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AssetTradeRequiredIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AssetTradeRequiredIdentifiableTransaction
     */
    'transaction_id': string;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AssetTradeRequiredIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetTradeRequiredIdentifiableTransaction
     */
    'incoming_entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetTradeRequiredIdentifiableTransaction
     */
    'outgoing_entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetTradeRequiredIdentifiableTransaction
     */
    'type': AssetTradeRequiredIdentifiableTransactionTypeEnum;
}

export const AssetTradeRequiredIdentifiableTransactionTypeEnum = {
    AssetTrade: 'asset_trade'
} as const;

export type AssetTradeRequiredIdentifiableTransactionTypeEnum = typeof AssetTradeRequiredIdentifiableTransactionTypeEnum[keyof typeof AssetTradeRequiredIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetTradeRequiredTransaction
 */
export interface AssetTradeRequiredTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTradeRequiredTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AssetTradeRequiredTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetTradeRequiredTransaction
     */
    'incoming_entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetTradeRequiredTransaction
     */
    'outgoing_entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetTradeRequiredTransaction
     */
    'type': AssetTradeRequiredTransactionTypeEnum;
}

export const AssetTradeRequiredTransactionTypeEnum = {
    AssetTrade: 'asset_trade'
} as const;

export type AssetTradeRequiredTransactionTypeEnum = typeof AssetTradeRequiredTransactionTypeEnum[keyof typeof AssetTradeRequiredTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetTradeTransactionInput
 */
export interface AssetTradeTransactionInput {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTradeTransactionInput
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItem>}
     * @memberof AssetTradeTransactionInput
     */
    'fees'?: Array<TransactionFeeItem> | null;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof AssetTradeTransactionInput
     */
    'incoming_entry': TransactionEntry;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof AssetTradeTransactionInput
     */
    'outgoing_entry': TransactionEntry;
    /**
     * 
     * @type {string}
     * @memberof AssetTradeTransactionInput
     */
    'type': AssetTradeTransactionInputTypeEnum;
}

export const AssetTradeTransactionInputTypeEnum = {
    AssetTrade: 'asset_trade'
} as const;

export type AssetTradeTransactionInputTypeEnum = typeof AssetTradeTransactionInputTypeEnum[keyof typeof AssetTradeTransactionInputTypeEnum];

/**
 * 
 * @export
 * @interface AssetTradeTransactionWithEntryIds
 */
export interface AssetTradeTransactionWithEntryIds {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTradeTransactionWithEntryIds
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AssetTradeTransactionWithEntryIds
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetTradeTransactionWithEntryIds
     */
    'incoming_entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetTradeTransactionWithEntryIds
     */
    'outgoing_entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetTradeTransactionWithEntryIds
     */
    'type': AssetTradeTransactionWithEntryIdsTypeEnum;
}

export const AssetTradeTransactionWithEntryIdsTypeEnum = {
    AssetTrade: 'asset_trade'
} as const;

export type AssetTradeTransactionWithEntryIdsTypeEnum = typeof AssetTradeTransactionWithEntryIdsTypeEnum[keyof typeof AssetTradeTransactionWithEntryIdsTypeEnum];

/**
 * 
 * @export
 * @interface AssetTransferInIdentifiableTransaction
 */
export interface AssetTransferInIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTransferInIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AssetTransferInIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AssetTransferInIdentifiableTransaction
     */
    'transaction_id': string | null;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AssetTransferInIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetTransferInIdentifiableTransaction
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetTransferInIdentifiableTransaction
     */
    'type': AssetTransferInIdentifiableTransactionTypeEnum;
}

export const AssetTransferInIdentifiableTransactionTypeEnum = {
    AssetTransferIn: 'asset_transfer_in'
} as const;

export type AssetTransferInIdentifiableTransactionTypeEnum = typeof AssetTransferInIdentifiableTransactionTypeEnum[keyof typeof AssetTransferInIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetTransferInRequiredIdentifiableTransaction
 */
export interface AssetTransferInRequiredIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTransferInRequiredIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AssetTransferInRequiredIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AssetTransferInRequiredIdentifiableTransaction
     */
    'transaction_id': string;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AssetTransferInRequiredIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetTransferInRequiredIdentifiableTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetTransferInRequiredIdentifiableTransaction
     */
    'type': AssetTransferInRequiredIdentifiableTransactionTypeEnum;
}

export const AssetTransferInRequiredIdentifiableTransactionTypeEnum = {
    AssetTransferIn: 'asset_transfer_in'
} as const;

export type AssetTransferInRequiredIdentifiableTransactionTypeEnum = typeof AssetTransferInRequiredIdentifiableTransactionTypeEnum[keyof typeof AssetTransferInRequiredIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetTransferInRequiredTransaction
 */
export interface AssetTransferInRequiredTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTransferInRequiredTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AssetTransferInRequiredTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetTransferInRequiredTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetTransferInRequiredTransaction
     */
    'type': AssetTransferInRequiredTransactionTypeEnum;
}

export const AssetTransferInRequiredTransactionTypeEnum = {
    AssetTransferIn: 'asset_transfer_in'
} as const;

export type AssetTransferInRequiredTransactionTypeEnum = typeof AssetTransferInRequiredTransactionTypeEnum[keyof typeof AssetTransferInRequiredTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetTransferInTransactionInput
 */
export interface AssetTransferInTransactionInput {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTransferInTransactionInput
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItem>}
     * @memberof AssetTransferInTransactionInput
     */
    'fees'?: Array<TransactionFeeItem> | null;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof AssetTransferInTransactionInput
     */
    'entry': TransactionEntry;
    /**
     * 
     * @type {string}
     * @memberof AssetTransferInTransactionInput
     */
    'type': AssetTransferInTransactionInputTypeEnum;
}

export const AssetTransferInTransactionInputTypeEnum = {
    AssetTransferIn: 'asset_transfer_in'
} as const;

export type AssetTransferInTransactionInputTypeEnum = typeof AssetTransferInTransactionInputTypeEnum[keyof typeof AssetTransferInTransactionInputTypeEnum];

/**
 * 
 * @export
 * @interface AssetTransferInTransactionWithEntryIds
 */
export interface AssetTransferInTransactionWithEntryIds {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTransferInTransactionWithEntryIds
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AssetTransferInTransactionWithEntryIds
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetTransferInTransactionWithEntryIds
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetTransferInTransactionWithEntryIds
     */
    'type': AssetTransferInTransactionWithEntryIdsTypeEnum;
}

export const AssetTransferInTransactionWithEntryIdsTypeEnum = {
    AssetTransferIn: 'asset_transfer_in'
} as const;

export type AssetTransferInTransactionWithEntryIdsTypeEnum = typeof AssetTransferInTransactionWithEntryIdsTypeEnum[keyof typeof AssetTransferInTransactionWithEntryIdsTypeEnum];

/**
 * 
 * @export
 * @interface AssetTransferOutIdentifiableTransaction
 */
export interface AssetTransferOutIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTransferOutIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AssetTransferOutIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AssetTransferOutIdentifiableTransaction
     */
    'transaction_id': string | null;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AssetTransferOutIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetTransferOutIdentifiableTransaction
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetTransferOutIdentifiableTransaction
     */
    'type': AssetTransferOutIdentifiableTransactionTypeEnum;
}

export const AssetTransferOutIdentifiableTransactionTypeEnum = {
    AssetTransferOut: 'asset_transfer_out'
} as const;

export type AssetTransferOutIdentifiableTransactionTypeEnum = typeof AssetTransferOutIdentifiableTransactionTypeEnum[keyof typeof AssetTransferOutIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetTransferOutRequiredIdentifiableTransaction
 */
export interface AssetTransferOutRequiredIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTransferOutRequiredIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AssetTransferOutRequiredIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof AssetTransferOutRequiredIdentifiableTransaction
     */
    'transaction_id': string;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof AssetTransferOutRequiredIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetTransferOutRequiredIdentifiableTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetTransferOutRequiredIdentifiableTransaction
     */
    'type': AssetTransferOutRequiredIdentifiableTransactionTypeEnum;
}

export const AssetTransferOutRequiredIdentifiableTransactionTypeEnum = {
    AssetTransferOut: 'asset_transfer_out'
} as const;

export type AssetTransferOutRequiredIdentifiableTransactionTypeEnum = typeof AssetTransferOutRequiredIdentifiableTransactionTypeEnum[keyof typeof AssetTransferOutRequiredIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetTransferOutRequiredTransaction
 */
export interface AssetTransferOutRequiredTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTransferOutRequiredTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof AssetTransferOutRequiredTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof AssetTransferOutRequiredTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetTransferOutRequiredTransaction
     */
    'type': AssetTransferOutRequiredTransactionTypeEnum;
}

export const AssetTransferOutRequiredTransactionTypeEnum = {
    AssetTransferOut: 'asset_transfer_out'
} as const;

export type AssetTransferOutRequiredTransactionTypeEnum = typeof AssetTransferOutRequiredTransactionTypeEnum[keyof typeof AssetTransferOutRequiredTransactionTypeEnum];

/**
 * 
 * @export
 * @interface AssetTransferOutTransactionInput
 */
export interface AssetTransferOutTransactionInput {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTransferOutTransactionInput
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItem>}
     * @memberof AssetTransferOutTransactionInput
     */
    'fees'?: Array<TransactionFeeItem> | null;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof AssetTransferOutTransactionInput
     */
    'entry': TransactionEntry;
    /**
     * 
     * @type {string}
     * @memberof AssetTransferOutTransactionInput
     */
    'type': AssetTransferOutTransactionInputTypeEnum;
}

export const AssetTransferOutTransactionInputTypeEnum = {
    AssetTransferOut: 'asset_transfer_out'
} as const;

export type AssetTransferOutTransactionInputTypeEnum = typeof AssetTransferOutTransactionInputTypeEnum[keyof typeof AssetTransferOutTransactionInputTypeEnum];

/**
 * 
 * @export
 * @interface AssetTransferOutTransactionWithEntryIds
 */
export interface AssetTransferOutTransactionWithEntryIds {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof AssetTransferOutTransactionWithEntryIds
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof AssetTransferOutTransactionWithEntryIds
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof AssetTransferOutTransactionWithEntryIds
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof AssetTransferOutTransactionWithEntryIds
     */
    'type': AssetTransferOutTransactionWithEntryIdsTypeEnum;
}

export const AssetTransferOutTransactionWithEntryIdsTypeEnum = {
    AssetTransferOut: 'asset_transfer_out'
} as const;

export type AssetTransferOutTransactionWithEntryIdsTypeEnum = typeof AssetTransferOutTransactionWithEntryIdsTypeEnum[keyof typeof AssetTransferOutTransactionWithEntryIdsTypeEnum];

/**
 * 
 * @export
 * @interface AssetType
 */
export interface AssetType {
    /**
     * The id of the asset type
     * @type {number}
     * @memberof AssetType
     */
    'id': number;
    /**
     * The name of the asset type
     * @type {string}
     * @memberof AssetType
     */
    'name': string;
}
/**
 * 
 * @export
 * @interface AssetsPage
 */
export interface AssetsPage {
    /**
     * The lookup tables for the results
     * @type {AssetLookupTables}
     * @memberof AssetsPage
     */
    'lookup_tables': AssetLookupTables;
    /**
     * One page of results
     * @type {Array<AssetAssetRequiredAssetTypeIdWithId>}
     * @memberof AssetsPage
     */
    'results': Array<AssetAssetRequiredAssetTypeIdWithId>;
    /**
     * The total number of results available
     * @type {number}
     * @memberof AssetsPage
     */
    'total_results': number;
}
/**
 * 
 * @export
 * @interface AttachImportFilesRequest
 */
export interface AttachImportFilesRequest {
    /**
     * 
     * @type {Array<string>}
     * @memberof AttachImportFilesRequest
     */
    'file_ids': Array<string>;
}
/**
 * 
 * @export
 * @interface Auth
 */
export interface Auth {
    /**
     * 
     * @type {string}
     * @memberof Auth
     */
    'refresh_token'?: string | null;
    /**
     * The JWT bearer authentication token.
     * @type {string}
     * @memberof Auth
     */
    'token': string;
}
/**
 * 
 * @export
 * @interface AuthMe
 */
export interface AuthMe {
    /**
     * 
     * @type {boolean}
     * @memberof AuthMe
     */
    'ai_features_enabled': boolean;
    /**
     * 
     * @type {DefaultAsset}
     * @memberof AuthMe
     */
    'default_asset'?: DefaultAsset | null;
    /**
     * 
     * @type {number}
     * @memberof AuthMe
     */
    'onboarding_version': number;
    /**
     * 
     * @type {string}
     * @memberof AuthMe
     */
    'role': string;
    /**
     * 
     * @type {string}
     * @memberof AuthMe
     */
    'user_id': string;
    /**
     * 
     * @type {UserMetadata}
     * @memberof AuthMe
     */
    'user_metadata'?: UserMetadata | null;
}
/**
 * 
 * @export
 * @enum {string}
 */

export const BindingUpdateStatus = {
    Active: 'active',
    Paused: 'paused'
} as const;

export type BindingUpdateStatus = typeof BindingUpdateStatus[keyof typeof BindingUpdateStatus];


/**
 * 
 * @export
 * @enum {string}
 */

export const BindingWriteMode = {
    Ghost: 'ghost',
    Trusted: 'trusted'
} as const;

export type BindingWriteMode = typeof BindingWriteMode[keyof typeof BindingWriteMode];


/**
 * 
 * @export
 * @interface CashBalanceTransferIdentifiableTransaction
 */
export interface CashBalanceTransferIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashBalanceTransferIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof CashBalanceTransferIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof CashBalanceTransferIdentifiableTransaction
     */
    'transaction_id': string | null;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof CashBalanceTransferIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof CashBalanceTransferIdentifiableTransaction
     */
    'incoming_change': TransactionEntryWithEntryId;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof CashBalanceTransferIdentifiableTransaction
     */
    'outgoing_change': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof CashBalanceTransferIdentifiableTransaction
     */
    'type': CashBalanceTransferIdentifiableTransactionTypeEnum;
}

export const CashBalanceTransferIdentifiableTransactionTypeEnum = {
    CashBalanceTransfer: 'cash_balance_transfer'
} as const;

export type CashBalanceTransferIdentifiableTransactionTypeEnum = typeof CashBalanceTransferIdentifiableTransactionTypeEnum[keyof typeof CashBalanceTransferIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface CashBalanceTransferRequiredIdentifiableTransaction
 */
export interface CashBalanceTransferRequiredIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashBalanceTransferRequiredIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof CashBalanceTransferRequiredIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof CashBalanceTransferRequiredIdentifiableTransaction
     */
    'transaction_id': string;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof CashBalanceTransferRequiredIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof CashBalanceTransferRequiredIdentifiableTransaction
     */
    'incoming_change': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof CashBalanceTransferRequiredIdentifiableTransaction
     */
    'outgoing_change': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof CashBalanceTransferRequiredIdentifiableTransaction
     */
    'type': CashBalanceTransferRequiredIdentifiableTransactionTypeEnum;
}

export const CashBalanceTransferRequiredIdentifiableTransactionTypeEnum = {
    CashBalanceTransfer: 'cash_balance_transfer'
} as const;

export type CashBalanceTransferRequiredIdentifiableTransactionTypeEnum = typeof CashBalanceTransferRequiredIdentifiableTransactionTypeEnum[keyof typeof CashBalanceTransferRequiredIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface CashBalanceTransferRequiredTransaction
 */
export interface CashBalanceTransferRequiredTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashBalanceTransferRequiredTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof CashBalanceTransferRequiredTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof CashBalanceTransferRequiredTransaction
     */
    'incoming_change': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof CashBalanceTransferRequiredTransaction
     */
    'outgoing_change': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof CashBalanceTransferRequiredTransaction
     */
    'type': CashBalanceTransferRequiredTransactionTypeEnum;
}

export const CashBalanceTransferRequiredTransactionTypeEnum = {
    CashBalanceTransfer: 'cash_balance_transfer'
} as const;

export type CashBalanceTransferRequiredTransactionTypeEnum = typeof CashBalanceTransferRequiredTransactionTypeEnum[keyof typeof CashBalanceTransferRequiredTransactionTypeEnum];

/**
 * 
 * @export
 * @interface CashBalanceTransferTransactionInput
 */
export interface CashBalanceTransferTransactionInput {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashBalanceTransferTransactionInput
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItem>}
     * @memberof CashBalanceTransferTransactionInput
     */
    'fees'?: Array<TransactionFeeItem> | null;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof CashBalanceTransferTransactionInput
     */
    'incoming_change': TransactionEntry;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof CashBalanceTransferTransactionInput
     */
    'outgoing_change': TransactionEntry;
    /**
     * 
     * @type {string}
     * @memberof CashBalanceTransferTransactionInput
     */
    'type': CashBalanceTransferTransactionInputTypeEnum;
}

export const CashBalanceTransferTransactionInputTypeEnum = {
    CashBalanceTransfer: 'cash_balance_transfer'
} as const;

export type CashBalanceTransferTransactionInputTypeEnum = typeof CashBalanceTransferTransactionInputTypeEnum[keyof typeof CashBalanceTransferTransactionInputTypeEnum];

/**
 * 
 * @export
 * @interface CashBalanceTransferTransactionWithEntryIds
 */
export interface CashBalanceTransferTransactionWithEntryIds {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashBalanceTransferTransactionWithEntryIds
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof CashBalanceTransferTransactionWithEntryIds
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof CashBalanceTransferTransactionWithEntryIds
     */
    'incoming_change': TransactionEntryWithEntryId;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof CashBalanceTransferTransactionWithEntryIds
     */
    'outgoing_change': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof CashBalanceTransferTransactionWithEntryIds
     */
    'type': CashBalanceTransferTransactionWithEntryIdsTypeEnum;
}

export const CashBalanceTransferTransactionWithEntryIdsTypeEnum = {
    CashBalanceTransfer: 'cash_balance_transfer'
} as const;

export type CashBalanceTransferTransactionWithEntryIdsTypeEnum = typeof CashBalanceTransferTransactionWithEntryIdsTypeEnum[keyof typeof CashBalanceTransferTransactionWithEntryIdsTypeEnum];

/**
 * 
 * @export
 * @interface CashDividendIdentifiableTransaction
 */
export interface CashDividendIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashDividendIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof CashDividendIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof CashDividendIdentifiableTransaction
     */
    'transaction_id': string | null;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof CashDividendIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof CashDividendIdentifiableTransaction
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * An id of a cash asset for which the dividends were paid for.
     * @type {number}
     * @memberof CashDividendIdentifiableTransaction
     */
    'origin_asset_id': number;
    /**
     * 
     * @type {string}
     * @memberof CashDividendIdentifiableTransaction
     */
    'type': CashDividendIdentifiableTransactionTypeEnum;
}

export const CashDividendIdentifiableTransactionTypeEnum = {
    CashDividend: 'cash_dividend'
} as const;

export type CashDividendIdentifiableTransactionTypeEnum = typeof CashDividendIdentifiableTransactionTypeEnum[keyof typeof CashDividendIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface CashDividendRequiredIdentifiableTransaction
 */
export interface CashDividendRequiredIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashDividendRequiredIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof CashDividendRequiredIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof CashDividendRequiredIdentifiableTransaction
     */
    'transaction_id': string;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof CashDividendRequiredIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof CashDividendRequiredIdentifiableTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * An id of a cash asset for which the dividends were paid for.
     * @type {number}
     * @memberof CashDividendRequiredIdentifiableTransaction
     */
    'origin_asset_id': number;
    /**
     * 
     * @type {string}
     * @memberof CashDividendRequiredIdentifiableTransaction
     */
    'type': CashDividendRequiredIdentifiableTransactionTypeEnum;
}

export const CashDividendRequiredIdentifiableTransactionTypeEnum = {
    CashDividend: 'cash_dividend'
} as const;

export type CashDividendRequiredIdentifiableTransactionTypeEnum = typeof CashDividendRequiredIdentifiableTransactionTypeEnum[keyof typeof CashDividendRequiredIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface CashDividendRequiredTransaction
 */
export interface CashDividendRequiredTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashDividendRequiredTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof CashDividendRequiredTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof CashDividendRequiredTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * An id of a cash asset for which the dividends were paid for.
     * @type {number}
     * @memberof CashDividendRequiredTransaction
     */
    'origin_asset_id': number;
    /**
     * 
     * @type {string}
     * @memberof CashDividendRequiredTransaction
     */
    'type': CashDividendRequiredTransactionTypeEnum;
}

export const CashDividendRequiredTransactionTypeEnum = {
    CashDividend: 'cash_dividend'
} as const;

export type CashDividendRequiredTransactionTypeEnum = typeof CashDividendRequiredTransactionTypeEnum[keyof typeof CashDividendRequiredTransactionTypeEnum];

/**
 * 
 * @export
 * @interface CashDividendTransactionInput
 */
export interface CashDividendTransactionInput {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashDividendTransactionInput
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItem>}
     * @memberof CashDividendTransactionInput
     */
    'fees'?: Array<TransactionFeeItem> | null;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof CashDividendTransactionInput
     */
    'entry': TransactionEntry;
    /**
     * An id of a cash asset for which the dividends were paid for.
     * @type {number}
     * @memberof CashDividendTransactionInput
     */
    'origin_asset_id': number;
    /**
     * 
     * @type {string}
     * @memberof CashDividendTransactionInput
     */
    'type': CashDividendTransactionInputTypeEnum;
}

export const CashDividendTransactionInputTypeEnum = {
    CashDividend: 'cash_dividend'
} as const;

export type CashDividendTransactionInputTypeEnum = typeof CashDividendTransactionInputTypeEnum[keyof typeof CashDividendTransactionInputTypeEnum];

/**
 * 
 * @export
 * @interface CashDividendTransactionWithEntryIds
 */
export interface CashDividendTransactionWithEntryIds {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashDividendTransactionWithEntryIds
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof CashDividendTransactionWithEntryIds
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof CashDividendTransactionWithEntryIds
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * An id of a cash asset for which the dividends were paid for.
     * @type {number}
     * @memberof CashDividendTransactionWithEntryIds
     */
    'origin_asset_id': number;
    /**
     * 
     * @type {string}
     * @memberof CashDividendTransactionWithEntryIds
     */
    'type': CashDividendTransactionWithEntryIdsTypeEnum;
}

export const CashDividendTransactionWithEntryIdsTypeEnum = {
    CashDividend: 'cash_dividend'
} as const;

export type CashDividendTransactionWithEntryIdsTypeEnum = typeof CashDividendTransactionWithEntryIdsTypeEnum[keyof typeof CashDividendTransactionWithEntryIdsTypeEnum];

/**
 * 
 * @export
 * @interface CashPortfolio
 */
export interface CashPortfolio {
    /**
     * 
     * @type {string}
     * @memberof CashPortfolio
     */
    'account_id': string;
    /**
     * 
     * @type {number}
     * @memberof CashPortfolio
     */
    'asset_id': number;
    /**
     * 
     * @type {number}
     * @memberof CashPortfolio
     */
    'dividends': number;
    /**
     * 
     * @type {number}
     * @memberof CashPortfolio
     */
    'fees': number;
    /**
     * 
     * @type {number}
     * @memberof CashPortfolio
     */
    'units': number;
}
/**
 * 
 * @export
 * @interface CashTransferInIdentifiableTransaction
 */
export interface CashTransferInIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashTransferInIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof CashTransferInIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof CashTransferInIdentifiableTransaction
     */
    'transaction_id': string | null;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof CashTransferInIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof CashTransferInIdentifiableTransaction
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof CashTransferInIdentifiableTransaction
     */
    'type': CashTransferInIdentifiableTransactionTypeEnum;
}

export const CashTransferInIdentifiableTransactionTypeEnum = {
    CashTransferIn: 'cash_transfer_in'
} as const;

export type CashTransferInIdentifiableTransactionTypeEnum = typeof CashTransferInIdentifiableTransactionTypeEnum[keyof typeof CashTransferInIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface CashTransferInRequiredIdentifiableTransaction
 */
export interface CashTransferInRequiredIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashTransferInRequiredIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof CashTransferInRequiredIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof CashTransferInRequiredIdentifiableTransaction
     */
    'transaction_id': string;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof CashTransferInRequiredIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof CashTransferInRequiredIdentifiableTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof CashTransferInRequiredIdentifiableTransaction
     */
    'type': CashTransferInRequiredIdentifiableTransactionTypeEnum;
}

export const CashTransferInRequiredIdentifiableTransactionTypeEnum = {
    CashTransferIn: 'cash_transfer_in'
} as const;

export type CashTransferInRequiredIdentifiableTransactionTypeEnum = typeof CashTransferInRequiredIdentifiableTransactionTypeEnum[keyof typeof CashTransferInRequiredIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface CashTransferInRequiredTransaction
 */
export interface CashTransferInRequiredTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashTransferInRequiredTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof CashTransferInRequiredTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof CashTransferInRequiredTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof CashTransferInRequiredTransaction
     */
    'type': CashTransferInRequiredTransactionTypeEnum;
}

export const CashTransferInRequiredTransactionTypeEnum = {
    CashTransferIn: 'cash_transfer_in'
} as const;

export type CashTransferInRequiredTransactionTypeEnum = typeof CashTransferInRequiredTransactionTypeEnum[keyof typeof CashTransferInRequiredTransactionTypeEnum];

/**
 * 
 * @export
 * @interface CashTransferInTransactionInput
 */
export interface CashTransferInTransactionInput {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashTransferInTransactionInput
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItem>}
     * @memberof CashTransferInTransactionInput
     */
    'fees'?: Array<TransactionFeeItem> | null;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof CashTransferInTransactionInput
     */
    'entry': TransactionEntry;
    /**
     * 
     * @type {string}
     * @memberof CashTransferInTransactionInput
     */
    'type': CashTransferInTransactionInputTypeEnum;
}

export const CashTransferInTransactionInputTypeEnum = {
    CashTransferIn: 'cash_transfer_in'
} as const;

export type CashTransferInTransactionInputTypeEnum = typeof CashTransferInTransactionInputTypeEnum[keyof typeof CashTransferInTransactionInputTypeEnum];

/**
 * 
 * @export
 * @interface CashTransferInTransactionWithEntryIds
 */
export interface CashTransferInTransactionWithEntryIds {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashTransferInTransactionWithEntryIds
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof CashTransferInTransactionWithEntryIds
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof CashTransferInTransactionWithEntryIds
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof CashTransferInTransactionWithEntryIds
     */
    'type': CashTransferInTransactionWithEntryIdsTypeEnum;
}

export const CashTransferInTransactionWithEntryIdsTypeEnum = {
    CashTransferIn: 'cash_transfer_in'
} as const;

export type CashTransferInTransactionWithEntryIdsTypeEnum = typeof CashTransferInTransactionWithEntryIdsTypeEnum[keyof typeof CashTransferInTransactionWithEntryIdsTypeEnum];

/**
 * 
 * @export
 * @interface CashTransferOutIdentifiableTransaction
 */
export interface CashTransferOutIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashTransferOutIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof CashTransferOutIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof CashTransferOutIdentifiableTransaction
     */
    'transaction_id': string | null;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof CashTransferOutIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof CashTransferOutIdentifiableTransaction
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof CashTransferOutIdentifiableTransaction
     */
    'type': CashTransferOutIdentifiableTransactionTypeEnum;
}

export const CashTransferOutIdentifiableTransactionTypeEnum = {
    CashTransferOut: 'cash_transfer_out'
} as const;

export type CashTransferOutIdentifiableTransactionTypeEnum = typeof CashTransferOutIdentifiableTransactionTypeEnum[keyof typeof CashTransferOutIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface CashTransferOutRequiredIdentifiableTransaction
 */
export interface CashTransferOutRequiredIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashTransferOutRequiredIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof CashTransferOutRequiredIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof CashTransferOutRequiredIdentifiableTransaction
     */
    'transaction_id': string;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof CashTransferOutRequiredIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof CashTransferOutRequiredIdentifiableTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof CashTransferOutRequiredIdentifiableTransaction
     */
    'type': CashTransferOutRequiredIdentifiableTransactionTypeEnum;
}

export const CashTransferOutRequiredIdentifiableTransactionTypeEnum = {
    CashTransferOut: 'cash_transfer_out'
} as const;

export type CashTransferOutRequiredIdentifiableTransactionTypeEnum = typeof CashTransferOutRequiredIdentifiableTransactionTypeEnum[keyof typeof CashTransferOutRequiredIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface CashTransferOutRequiredTransaction
 */
export interface CashTransferOutRequiredTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashTransferOutRequiredTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof CashTransferOutRequiredTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof CashTransferOutRequiredTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof CashTransferOutRequiredTransaction
     */
    'type': CashTransferOutRequiredTransactionTypeEnum;
}

export const CashTransferOutRequiredTransactionTypeEnum = {
    CashTransferOut: 'cash_transfer_out'
} as const;

export type CashTransferOutRequiredTransactionTypeEnum = typeof CashTransferOutRequiredTransactionTypeEnum[keyof typeof CashTransferOutRequiredTransactionTypeEnum];

/**
 * 
 * @export
 * @interface CashTransferOutTransactionInput
 */
export interface CashTransferOutTransactionInput {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashTransferOutTransactionInput
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItem>}
     * @memberof CashTransferOutTransactionInput
     */
    'fees'?: Array<TransactionFeeItem> | null;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof CashTransferOutTransactionInput
     */
    'entry': TransactionEntry;
    /**
     * 
     * @type {string}
     * @memberof CashTransferOutTransactionInput
     */
    'type': CashTransferOutTransactionInputTypeEnum;
}

export const CashTransferOutTransactionInputTypeEnum = {
    CashTransferOut: 'cash_transfer_out'
} as const;

export type CashTransferOutTransactionInputTypeEnum = typeof CashTransferOutTransactionInputTypeEnum[keyof typeof CashTransferOutTransactionInputTypeEnum];

/**
 * 
 * @export
 * @interface CashTransferOutTransactionWithEntryIds
 */
export interface CashTransferOutTransactionWithEntryIds {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof CashTransferOutTransactionWithEntryIds
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof CashTransferOutTransactionWithEntryIds
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof CashTransferOutTransactionWithEntryIds
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof CashTransferOutTransactionWithEntryIds
     */
    'type': CashTransferOutTransactionWithEntryIdsTypeEnum;
}

export const CashTransferOutTransactionWithEntryIdsTypeEnum = {
    CashTransferOut: 'cash_transfer_out'
} as const;

export type CashTransferOutTransactionWithEntryIdsTypeEnum = typeof CashTransferOutTransactionWithEntryIdsTypeEnum[keyof typeof CashTransferOutTransactionWithEntryIdsTypeEnum];

/**
 * 
 * @export
 * @interface CategoryIdentifiableCategoryType
 */
export interface CategoryIdentifiableCategoryType {
    /**
     * Category name
     * @type {string}
     * @memberof CategoryIdentifiableCategoryType
     */
    'category': string;
    /**
     * 
     * @type {CategoryType}
     * @memberof CategoryIdentifiableCategoryType
     */
    'category_type': CategoryType;
    /**
     * Icon identifier for the category
     * @type {string}
     * @memberof CategoryIdentifiableCategoryType
     */
    'icon': string;
    /**
     * Whether this is a global category available to all users
     * @type {boolean}
     * @memberof CategoryIdentifiableCategoryType
     */
    'is_global': boolean;
    /**
     * Whether this is a system category that cannot be modified
     * @type {boolean}
     * @memberof CategoryIdentifiableCategoryType
     */
    'is_system': boolean;
}
/**
 * 
 * @export
 * @interface CategoryMetadataLookupTables
 */
export interface CategoryMetadataLookupTables {
    /**
     * 
     * @type {Array<CategoryType>}
     * @memberof CategoryMetadataLookupTables
     */
    'category_types': Array<CategoryType>;
}
/**
 * 
 * @export
 * @interface CategoryRequiredCategoryTypeIdWithId
 */
export interface CategoryRequiredCategoryTypeIdWithId {
    /**
     * Category name
     * @type {string}
     * @memberof CategoryRequiredCategoryTypeIdWithId
     */
    'category': string;
    /**
     * 
     * @type {number}
     * @memberof CategoryRequiredCategoryTypeIdWithId
     */
    'category_type': number;
    /**
     * Icon identifier for the category
     * @type {string}
     * @memberof CategoryRequiredCategoryTypeIdWithId
     */
    'icon': string;
    /**
     * Whether this is a global category available to all users
     * @type {boolean}
     * @memberof CategoryRequiredCategoryTypeIdWithId
     */
    'is_global': boolean;
    /**
     * Whether this is a system category that cannot be modified
     * @type {boolean}
     * @memberof CategoryRequiredCategoryTypeIdWithId
     */
    'is_system': boolean;
    /**
     * Unique identifier for the category
     * @type {number}
     * @memberof CategoryRequiredCategoryTypeIdWithId
     */
    'id': number;
}
/**
 * 
 * @export
 * @interface CategoryType
 */
export interface CategoryType {
    /**
     * Whether this is a global type
     * @type {boolean}
     * @memberof CategoryType
     */
    'is_global': boolean;
    /**
     * The name of the category type
     * @type {string}
     * @memberof CategoryType
     */
    'name': string;
    /**
     * The ID of the category type
     * @type {number}
     * @memberof CategoryType
     */
    'id': number;
}
/**
 * 
 * @export
 * @interface CategoryType2
 */
export interface CategoryType2 {
    /**
     * Whether this is a global type
     * @type {boolean}
     * @memberof CategoryType2
     */
    'is_global': boolean;
    /**
     * The name of the category type
     * @type {string}
     * @memberof CategoryType2
     */
    'name': string;
}
/**
 * @type CombinedTransactionItem
 * @export
 */
export type CombinedTransactionItem = GroupTransactionItem | IndividualTransactionItem;

/**
 * 
 * @export
 * @interface CombinedTransactionsPage
 */
export interface CombinedTransactionsPage {
    /**
     * 
     * @type {boolean}
     * @memberof CombinedTransactionsPage
     */
    'has_more': boolean;
    /**
     * 
     * @type {MetadataLookupTables}
     * @memberof CombinedTransactionsPage
     */
    'lookup_tables': MetadataLookupTables;
    /**
     * 
     * @type {string}
     * @memberof CombinedTransactionsPage
     */
    'next_cursor'?: string | null;
    /**
     * 
     * @type {Array<CombinedTransactionItem>}
     * @memberof CombinedTransactionsPage
     */
    'results': Array<CombinedTransactionItem>;
    /**
     * 
     * @type {number}
     * @memberof CombinedTransactionsPage
     */
    'total_results'?: number | null;
}
/**
 * Relays the provider\'s OAuth redirect back to the server. Per RFC 6749 the provider returns either `code` (consent granted) or `error` (e.g. access_denied) — never both.
 * @export
 * @interface CompleteOAuthSessionRequest
 */
export interface CompleteOAuthSessionRequest {
    /**
     * 
     * @type {string}
     * @memberof CompleteOAuthSessionRequest
     */
    'code'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof CompleteOAuthSessionRequest
     */
    'error'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof CompleteOAuthSessionRequest
     */
    'error_description'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof CompleteOAuthSessionRequest
     */
    'state': string;
}
/**
 * 
 * @export
 * @interface CompleteOAuthSessionResponse
 */
export interface CompleteOAuthSessionResponse {
    /**
     * 
     * @type {ConnectorConnection}
     * @memberof CompleteOAuthSessionResponse
     */
    'connection': ConnectorConnection;
    /**
     * 
     * @type {OAuthSessionStatus}
     * @memberof CompleteOAuthSessionResponse
     */
    'status': OAuthSessionStatus;
}


/**
 * 
 * @export
 * @interface CompleteQuickUploadRequest
 */
export interface CompleteQuickUploadRequest {
    /**
     * 
     * @type {boolean}
     * @memberof CompleteQuickUploadRequest
     */
    'accepted': boolean;
}
/**
 * 
 * @export
 * @interface ConfirmFileResponse
 */
export interface ConfirmFileResponse {
    /**
     * 
     * @type {string}
     * @memberof ConfirmFileResponse
     */
    'id': string;
    /**
     * 
     * @type {string}
     * @memberof ConfirmFileResponse
     */
    'status': string;
    /**
     * 
     * @type {string}
     * @memberof ConfirmFileResponse
     */
    'updated_at': string;
}
/**
 * 
 * @export
 * @interface ConnectorBinding
 */
export interface ConnectorBinding {
    /**
     * 
     * @type {string}
     * @memberof ConnectorBinding
     */
    'connection_id': string;
    /**
     * 
     * @type {number}
     * @memberof ConnectorBinding
     */
    'created_at': number;
    /**
     * 
     * @type {string}
     * @memberof ConnectorBinding
     */
    'id': string;
    /**
     * 
     * @type {string}
     * @memberof ConnectorBinding
     */
    'import_session_id'?: string | null;
    /**
     * 
     * @type {number}
     * @memberof ConnectorBinding
     */
    'last_sync_at'?: number | null;
    /**
     * 
     * @type {string}
     * @memberof ConnectorBinding
     */
    'last_sync_error'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ConnectorBinding
     */
    'last_sync_status'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ConnectorBinding
     */
    'provider_account_id': string;
    /**
     * 
     * @type {string}
     * @memberof ConnectorBinding
     */
    'status': string;
    /**
     * 
     * @type {string}
     * @memberof ConnectorBinding
     */
    'sverto_account_id': string;
    /**
     * 
     * @type {number}
     * @memberof ConnectorBinding
     */
    'synced_through'?: number | null;
    /**
     * 
     * @type {number}
     * @memberof ConnectorBinding
     */
    'updated_at': number;
    /**
     * 
     * @type {string}
     * @memberof ConnectorBinding
     */
    'write_mode': string;
}
/**
 * 
 * @export
 * @interface ConnectorConnection
 */
export interface ConnectorConnection {
    /**
     * 
     * @type {number}
     * @memberof ConnectorConnection
     */
    'consent_expires_at'?: number | null;
    /**
     * 
     * @type {number}
     * @memberof ConnectorConnection
     */
    'created_at': number;
    /**
     * 
     * @type {CredentialMode}
     * @memberof ConnectorConnection
     */
    'credential_mode': CredentialMode;
    /**
     * 
     * @type {string}
     * @memberof ConnectorConnection
     */
    'id': string;
    /**
     * 
     * @type {boolean}
     * @memberof ConnectorConnection
     */
    'links_by_import': boolean;
    /**
     * 
     * @type {string}
     * @memberof ConnectorConnection
     */
    'provider_key_id'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ConnectorConnection
     */
    'provider_kind': string;
    /**
     * 
     * @type {string}
     * @memberof ConnectorConnection
     */
    'status': string;
    /**
     * 
     * @type {number}
     * @memberof ConnectorConnection
     */
    'updated_at': number;
}


/**
 * 
 * @export
 * @interface ConnectorImportAccount
 */
export interface ConnectorImportAccount {
    /**
     * 
     * @type {string}
     * @memberof ConnectorImportAccount
     */
    'provider_account_id': string;
    /**
     * 
     * @type {string}
     * @memberof ConnectorImportAccount
     */
    'sverto_account_id': string;
}
/**
 * @type ConnectorImportFrom
 * @export
 */
export type ConnectorImportFrom = ConnectorImportFromOneOf | ConnectorImportFromOneOf1 | ConnectorImportFromOneOf2;

/**
 * 
 * @export
 * @interface ConnectorImportFromOneOf
 */
export interface ConnectorImportFromOneOf {
    /**
     * 
     * @type {string}
     * @memberof ConnectorImportFromOneOf
     */
    'kind': ConnectorImportFromOneOfKindEnum;
}

export const ConnectorImportFromOneOfKindEnum = {
    All: 'all'
} as const;

export type ConnectorImportFromOneOfKindEnum = typeof ConnectorImportFromOneOfKindEnum[keyof typeof ConnectorImportFromOneOfKindEnum];

/**
 * 
 * @export
 * @interface ConnectorImportFromOneOf1
 */
export interface ConnectorImportFromOneOf1 {
    /**
     * 
     * @type {string}
     * @memberof ConnectorImportFromOneOf1
     */
    'kind': ConnectorImportFromOneOf1KindEnum;
}

export const ConnectorImportFromOneOf1KindEnum = {
    AfterLastEntry: 'after_last_entry'
} as const;

export type ConnectorImportFromOneOf1KindEnum = typeof ConnectorImportFromOneOf1KindEnum[keyof typeof ConnectorImportFromOneOf1KindEnum];

/**
 * 
 * @export
 * @interface ConnectorImportFromOneOf2
 */
export interface ConnectorImportFromOneOf2 {
    /**
     * 
     * @type {string}
     * @memberof ConnectorImportFromOneOf2
     */
    'date': string;
    /**
     * 
     * @type {string}
     * @memberof ConnectorImportFromOneOf2
     */
    'kind': ConnectorImportFromOneOf2KindEnum;
}

export const ConnectorImportFromOneOf2KindEnum = {
    Date: 'date'
} as const;

export type ConnectorImportFromOneOf2KindEnum = typeof ConnectorImportFromOneOf2KindEnum[keyof typeof ConnectorImportFromOneOf2KindEnum];

/**
 * 
 * @export
 * @interface ConversationResponse
 */
export interface ConversationResponse {
    /**
     * 
     * @type {string}
     * @memberof ConversationResponse
     */
    'created_at': string;
    /**
     * 
     * @type {AiError}
     * @memberof ConversationResponse
     */
    'last_error'?: AiError | null;
    /**
     * 
     * @type {string}
     * @memberof ConversationResponse
     */
    'title'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ConversationResponse
     */
    'updated_at': string;
}
/**
 * 
 * @export
 * @interface CreateBindingRequest
 */
export interface CreateBindingRequest {
    /**
     * 
     * @type {ConnectorImportFrom}
     * @memberof CreateBindingRequest
     */
    'import_from': ConnectorImportFrom;
    /**
     * 
     * @type {string}
     * @memberof CreateBindingRequest
     */
    'provider_account_id'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof CreateBindingRequest
     */
    'sverto_account_id': string;
}
/**
 * 
 * @export
 * @interface CreateBindingResponse
 */
export interface CreateBindingResponse {
    /**
     * 
     * @type {string}
     * @memberof CreateBindingResponse
     */
    'binding_id': string;
}
/**
 * 
 * @export
 * @interface CreateCategoryRequest
 */
export interface CreateCategoryRequest {
    /**
     * Category name
     * @type {string}
     * @memberof CreateCategoryRequest
     */
    'category': string;
    /**
     * Category type ID
     * @type {number}
     * @memberof CreateCategoryRequest
     */
    'category_type_id': number;
    /**
     * Icon identifier
     * @type {string}
     * @memberof CreateCategoryRequest
     */
    'icon': string;
}
/**
 * 
 * @export
 * @interface CreateCategoryTypeRequest
 */
export interface CreateCategoryTypeRequest {
    /**
     * Category type name
     * @type {string}
     * @memberof CreateCategoryTypeRequest
     */
    'name': string;
}
/**
 * 
 * @export
 * @interface CreateConnectionRequest
 */
export interface CreateConnectionRequest {
    /**
     * 
     * @type {string}
     * @memberof CreateConnectionRequest
     */
    'credential'?: string | null;
    /**
     * 
     * @type {CredentialMode}
     * @memberof CreateConnectionRequest
     */
    'credential_mode': CredentialMode;
    /**
     * Non-secret credential identifier (e.g. Trading 212\'s API Key ID). Not routed through SecretProvider — only the actual secret half needs vault-grade storage.
     * @type {string}
     * @memberof CreateConnectionRequest
     */
    'provider_key_id'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof CreateConnectionRequest
     */
    'provider_kind': string;
}


/**
 * 
 * @export
 * @interface CreateConnectionResponse
 */
export interface CreateConnectionResponse {
    /**
     * 
     * @type {string}
     * @memberof CreateConnectionResponse
     */
    'connection_id': string;
}
/**
 * 
 * @export
 * @interface CreateConnectorImportRequest
 */
export interface CreateConnectorImportRequest {
    /**
     * 
     * @type {Array<ConnectorImportAccount>}
     * @memberof CreateConnectorImportRequest
     */
    'accounts': Array<ConnectorImportAccount>;
    /**
     * 
     * @type {ConnectorImportFrom}
     * @memberof CreateConnectorImportRequest
     */
    'import_from': ConnectorImportFrom;
}
/**
 * 
 * @export
 * @interface CreateConnectorImportResponse
 */
export interface CreateConnectorImportResponse {
    /**
     * 
     * @type {string}
     * @memberof CreateConnectorImportResponse
     */
    'import_session_id': string;
}
/**
 * 
 * @export
 * @interface CreateExportRequest
 */
export interface CreateExportRequest {
    /**
     * 
     * @type {ExportFormat}
     * @memberof CreateExportRequest
     */
    'format': ExportFormat;
}


/**
 * 
 * @export
 * @interface CreateFileRequest
 */
export interface CreateFileRequest {
    /**
     * MIME type. Must be non-empty, contain exactly one \'/\', and not include parameters.
     * @type {string}
     * @memberof CreateFileRequest
     */
    'mime_type': string;
    /**
     * Original file name. Must be 1-255 characters and must not contain path separators.
     * @type {string}
     * @memberof CreateFileRequest
     */
    'original_name': string;
    /**
     * File size in bytes. Must be between 1 and 20 MB (20,971,520 bytes).
     * @type {number}
     * @memberof CreateFileRequest
     */
    'size_bytes': number;
}
/**
 * 
 * @export
 * @interface CreateFileResponse
 */
export interface CreateFileResponse {
    /**
     * 
     * @type {string}
     * @memberof CreateFileResponse
     */
    'created_at': string;
    /**
     * 
     * @type {boolean}
     * @memberof CreateFileResponse
     */
    'has_thumbnail': boolean;
    /**
     * 
     * @type {string}
     * @memberof CreateFileResponse
     */
    'id': string;
    /**
     * 
     * @type {string}
     * @memberof CreateFileResponse
     */
    'mime_type': string;
    /**
     * 
     * @type {string}
     * @memberof CreateFileResponse
     */
    'original_name': string;
    /**
     * 
     * @type {number}
     * @memberof CreateFileResponse
     */
    'size_bytes': number;
    /**
     * 
     * @type {string}
     * @memberof CreateFileResponse
     */
    'status': string;
    /**
     * 
     * @type {string}
     * @memberof CreateFileResponse
     */
    'updated_at': string;
    /**
     * 
     * @type {UploadMetadata}
     * @memberof CreateFileResponse
     */
    'upload_metadata': UploadMetadata;
}
/**
 * 
 * @export
 * @interface CreateOAuthSessionRequest
 */
export interface CreateOAuthSessionRequest {
    /**
     * 
     * @type {string}
     * @memberof CreateOAuthSessionRequest
     */
    'bank_country'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof CreateOAuthSessionRequest
     */
    'bank_name'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof CreateOAuthSessionRequest
     */
    'redirect_uri'?: string | null;
}
/**
 * 
 * @export
 * @interface CreateOAuthSessionResponse
 */
export interface CreateOAuthSessionResponse {
    /**
     * 
     * @type {string}
     * @memberof CreateOAuthSessionResponse
     */
    'auth_url': string;
    /**
     * 
     * @type {string}
     * @memberof CreateOAuthSessionResponse
     */
    'session_id': string;
    /**
     * 
     * @type {string}
     * @memberof CreateOAuthSessionResponse
     */
    'state': string;
}
/**
 * 
 * @export
 * @interface CreatePropertyRequest
 */
export interface CreatePropertyRequest {
    /**
     * 
     * @type {number}
     * @memberof CreatePropertyRequest
     */
    'currency_asset_id': number;
    /**
     * 
     * @type {PropertyKind}
     * @memberof CreatePropertyRequest
     */
    'kind': PropertyKind;
    /**
     * 
     * @type {Array<string>}
     * @memberof CreatePropertyRequest
     */
    'loan_account_ids'?: Array<string>;
    /**
     * Account name
     * @type {string}
     * @memberof CreatePropertyRequest
     */
    'name': string;
    /**
     * Ownership share. Must be > 0 and <= 1.
     * @type {number}
     * @memberof CreatePropertyRequest
     */
    'ownership_share': number;
    /**
     * 
     * @type {PropertyPurchase}
     * @memberof CreatePropertyRequest
     */
    'purchase'?: PropertyPurchase | null;
    /**
     * Positive rate (e.g. exchange rate). Must be strictly greater than zero.
     * @type {number}
     * @memberof CreatePropertyRequest
     */
    'value': number;
}


/**
 * 
 * @export
 * @interface CreateQuickUploadRequest
 */
export interface CreateQuickUploadRequest {
    /**
     * 
     * @type {string}
     * @memberof CreateQuickUploadRequest
     */
    'file_id': string;
}
/**
 * 
 * @export
 * @enum {string}
 */

export const CredentialMode = {
    Stored: 'stored',
    Transient: 'transient',
    ClientSupplied: 'client_supplied'
} as const;

export type CredentialMode = typeof CredentialMode[keyof typeof CredentialMode];


/**
 * @type DecideHeldTransactionRequest
 * @export
 */
export type DecideHeldTransactionRequest = DecideHeldTransactionRequestOneOf | DecideHeldTransactionRequestOneOf1;

/**
 * 
 * @export
 * @interface DecideHeldTransactionRequestOneOf
 */
export interface DecideHeldTransactionRequestOneOf {
    /**
     * 
     * @type {string}
     * @memberof DecideHeldTransactionRequestOneOf
     */
    'decision': DecideHeldTransactionRequestOneOfDecisionEnum;
    /**
     * 
     * @type {string}
     * @memberof DecideHeldTransactionRequestOneOf
     */
    'transaction_id': string;
}

export const DecideHeldTransactionRequestOneOfDecisionEnum = {
    Same: 'same'
} as const;

export type DecideHeldTransactionRequestOneOfDecisionEnum = typeof DecideHeldTransactionRequestOneOfDecisionEnum[keyof typeof DecideHeldTransactionRequestOneOfDecisionEnum];

/**
 * 
 * @export
 * @interface DecideHeldTransactionRequestOneOf1
 */
export interface DecideHeldTransactionRequestOneOf1 {
    /**
     * 
     * @type {string}
     * @memberof DecideHeldTransactionRequestOneOf1
     */
    'decision': DecideHeldTransactionRequestOneOf1DecisionEnum;
}

export const DecideHeldTransactionRequestOneOf1DecisionEnum = {
    Different: 'different'
} as const;

export type DecideHeldTransactionRequestOneOf1DecisionEnum = typeof DecideHeldTransactionRequestOneOf1DecisionEnum[keyof typeof DecideHeldTransactionRequestOneOf1DecisionEnum];

/**
 * 
 * @export
 * @interface DefaultAsset
 */
export interface DefaultAsset {
    /**
     * 
     * @type {number}
     * @memberof DefaultAsset
     */
    'id': number;
    /**
     * 
     * @type {string}
     * @memberof DefaultAsset
     */
    'ticker': string;
}
/**
 * 
 * @export
 * @interface DeleteTransactionsRequest
 */
export interface DeleteTransactionsRequest {
    /**
     * 
     * @type {Array<string>}
     * @memberof DeleteTransactionsRequest
     */
    'group_ids': Array<string>;
    /**
     * 
     * @type {Array<string>}
     * @memberof DeleteTransactionsRequest
     */
    'transaction_ids': Array<string>;
}
/**
 * 
 * @export
 * @enum {string}
 */

export const ErrorType = {
    NotFound: 'NotFound',
    ValidationError: 'ValidationError',
    Unauthorized: 'Unauthorized',
    Forbidden: 'Forbidden',
    Conflict: 'Conflict',
    InternalServerError: 'InternalServerError',
    ServiceUnavailable: 'ServiceUnavailable',
    RateLimited: 'RateLimited',
    BadGateway: 'BadGateway',
    AiFeaturesDisabled: 'AiFeaturesDisabled'
} as const;

export type ErrorType = typeof ErrorType[keyof typeof ErrorType];


/**
 * The format of an export. Serde representation is lowercase (e.g. \"csv\", \"beancount\").
 * @export
 * @enum {string}
 */

export const ExportFormat = {
    Csv: 'csv',
    Beancount: 'beancount'
} as const;

export type ExportFormat = typeof ExportFormat[keyof typeof ExportFormat];


/**
 * 
 * @export
 * @interface FieldError
 */
export interface FieldError {
    /**
     * 
     * @type {string}
     * @memberof FieldError
     */
    'field': string;
    /**
     * 
     * @type {string}
     * @memberof FieldError
     */
    'message': string;
}
/**
 * 
 * @export
 * @interface FileUrlResponse
 */
export interface FileUrlResponse {
    /**
     * 
     * @type {number}
     * @memberof FileUrlResponse
     */
    'expires_in_seconds': number;
    /**
     * 
     * @type {string}
     * @memberof FileUrlResponse
     */
    'media_type': string;
    /**
     * 
     * @type {string}
     * @memberof FileUrlResponse
     */
    'url': string;
}
/**
 * 
 * @export
 * @interface GetAccountLiquidityTypesResponse
 */
export interface GetAccountLiquidityTypesResponse {
    /**
     * 
     * @type {Array<AccountType>}
     * @memberof GetAccountLiquidityTypesResponse
     */
    'account_liquidity_types': Array<AccountType>;
}
/**
 * 
 * @export
 * @interface GetAccountResponse
 */
export interface GetAccountResponse {
    /**
     * 
     * @type {AccountType}
     * @memberof GetAccountResponse
     */
    'account_type': AccountType;
    /**
     * Account name
     * @type {string}
     * @memberof GetAccountResponse
     */
    'name': string;
    /**
     * 
     * @type {Array<AccountIdentifier>}
     * @memberof GetAccountResponse
     */
    'identifiers'?: Array<AccountIdentifier>;
    /**
     * 
     * @type {AccountType}
     * @memberof GetAccountResponse
     */
    'liquidity_type': AccountType;
    /**
     * Ownership share. Must be > 0 and <= 1.
     * @type {number}
     * @memberof GetAccountResponse
     */
    'ownership_share': number;
}
/**
 * 
 * @export
 * @interface GetAccountTypesResponse
 */
export interface GetAccountTypesResponse {
    /**
     * 
     * @type {Array<AccountType>}
     * @memberof GetAccountTypesResponse
     */
    'account_types': Array<AccountType>;
}
/**
 * 
 * @export
 * @interface GetAccountsResponse
 */
export interface GetAccountsResponse {
    /**
     * 
     * @type {Array<GetAccountsResponseViewModelRow>}
     * @memberof GetAccountsResponse
     */
    'accounts': Array<GetAccountsResponseViewModelRow>;
    /**
     * 
     * @type {AccountMetadataLookupTables}
     * @memberof GetAccountsResponse
     */
    'lookup_tables': AccountMetadataLookupTables;
}
/**
 * 
 * @export
 * @interface GetAccountsResponseViewModelRow
 */
export interface GetAccountsResponseViewModelRow {
    /**
     * 
     * @type {number}
     * @memberof GetAccountsResponseViewModelRow
     */
    'account_type': number;
    /**
     * Account name
     * @type {string}
     * @memberof GetAccountsResponseViewModelRow
     */
    'name': string;
    /**
     * 
     * @type {string}
     * @memberof GetAccountsResponseViewModelRow
     */
    'account_id': string;
    /**
     * 
     * @type {number}
     * @memberof GetAccountsResponseViewModelRow
     */
    'liquidity_type': number;
    /**
     * Ownership share. Must be > 0 and <= 1.
     * @type {number}
     * @memberof GetAccountsResponseViewModelRow
     */
    'ownership_share': number;
    /**
     * 
     * @type {number}
     * @memberof GetAccountsResponseViewModelRow
     */
    'suggested_currency': number | null;
}
/**
 * 
 * @export
 * @interface GetAssetPairRatesResponse
 */
export interface GetAssetPairRatesResponse {
    /**
     * 
     * @type {string}
     * @memberof GetAssetPairRatesResponse
     */
    'range': string;
    /**
     * 
     * @type {Array<AssetRate>}
     * @memberof GetAssetPairRatesResponse
     */
    'rates': Array<AssetRate>;
}
/**
 * 
 * @export
 * @interface GetAssetPairResponse
 */
export interface GetAssetPairResponse {
    /**
     * 
     * @type {AssetIdentifiableAssetType}
     * @memberof GetAssetPairResponse
     */
    'main_asset': AssetIdentifiableAssetType;
    /**
     * 
     * @type {SharedAssetPairMetadata}
     * @memberof GetAssetPairResponse
     */
    'metadata': SharedAssetPairMetadata;
    /**
     * 
     * @type {AssetIdentifiableAssetType}
     * @memberof GetAssetPairResponse
     */
    'reference_asset': AssetIdentifiableAssetType;
}
/**
 * 
 * @export
 * @interface GetAssetResponse
 */
export interface GetAssetResponse {
    /**
     * 
     * @type {AssetType}
     * @memberof GetAssetResponse
     */
    'asset_type': AssetType;
    /**
     * Full name of the asset
     * @type {string}
     * @memberof GetAssetResponse
     */
    'name': string;
    /**
     * Short letter abbreviation of the asset
     * @type {string}
     * @memberof GetAssetResponse
     */
    'ticker': string;
    /**
     * The asset paired to this asset by default, with resolved ticker and name. Absent for assets that have no designated base pair (e.g. currencies).
     * @type {AssetPairInfo}
     * @memberof GetAssetResponse
     */
    'base_asset'?: AssetPairInfo | null;
    /**
     * Available pairs with resolved ticker and name info.
     * @type {Array<AssetPairInfo>}
     * @memberof GetAssetResponse
     */
    'pairs': Array<AssetPairInfo>;
}
/**
 * 
 * @export
 * @interface GetBindingsResponse
 */
export interface GetBindingsResponse {
    /**
     * 
     * @type {Array<ConnectorBinding>}
     * @memberof GetBindingsResponse
     */
    'bindings': Array<ConnectorBinding>;
}
/**
 * 
 * @export
 * @interface GetCategoriesResponse
 */
export interface GetCategoriesResponse {
    /**
     * 
     * @type {Array<CategoryRequiredCategoryTypeIdWithId>}
     * @memberof GetCategoriesResponse
     */
    'categories': Array<CategoryRequiredCategoryTypeIdWithId>;
    /**
     * 
     * @type {CategoryMetadataLookupTables}
     * @memberof GetCategoriesResponse
     */
    'lookup_tables': CategoryMetadataLookupTables;
}
/**
 * 
 * @export
 * @interface GetConnectionsResponse
 */
export interface GetConnectionsResponse {
    /**
     * 
     * @type {Array<ConnectorConnection>}
     * @memberof GetConnectionsResponse
     */
    'connections': Array<ConnectorConnection>;
}
/**
 * 
 * @export
 * @interface GetExportsResponse
 */
export interface GetExportsResponse {
    /**
     * 
     * @type {Array<IdentifiableExport>}
     * @memberof GetExportsResponse
     */
    'exports': Array<IdentifiableExport>;
}
/**
 * 
 * @export
 * @interface GetFileResponse
 */
export interface GetFileResponse {
    /**
     * 
     * @type {string}
     * @memberof GetFileResponse
     */
    'created_at': string;
    /**
     * 
     * @type {boolean}
     * @memberof GetFileResponse
     */
    'has_thumbnail': boolean;
    /**
     * 
     * @type {string}
     * @memberof GetFileResponse
     */
    'id': string;
    /**
     * 
     * @type {string}
     * @memberof GetFileResponse
     */
    'mime_type': string;
    /**
     * 
     * @type {string}
     * @memberof GetFileResponse
     */
    'original_name': string;
    /**
     * 
     * @type {number}
     * @memberof GetFileResponse
     */
    'size_bytes': number;
    /**
     * 
     * @type {string}
     * @memberof GetFileResponse
     */
    'status': string;
    /**
     * 
     * @type {string}
     * @memberof GetFileResponse
     */
    'updated_at': string;
}
/**
 * 
 * @export
 * @interface GetHeldTransactionsResponse
 */
export interface GetHeldTransactionsResponse {
    /**
     * 
     * @type {Array<IdentifiableHeldTransaction>}
     * @memberof GetHeldTransactionsResponse
     */
    'held_transactions': Array<IdentifiableHeldTransaction>;
    /**
     * 
     * @type {MetadataLookupTables}
     * @memberof GetHeldTransactionsResponse
     */
    'lookup_tables': MetadataLookupTables;
}
/**
 * 
 * @export
 * @interface GetHoldingsResponse
 */
export interface GetHoldingsResponse {
    /**
     * 
     * @type {Array<GetHoldingsResponseViewModelRow>}
     * @memberof GetHoldingsResponse
     */
    'holdings': Array<GetHoldingsResponseViewModelRow>;
    /**
     * 
     * @type {HoldingsMetadataLookupTables}
     * @memberof GetHoldingsResponse
     */
    'lookup_tables': HoldingsMetadataLookupTables;
}
/**
 * 
 * @export
 * @interface GetHoldingsResponseViewModelRow
 */
export interface GetHoldingsResponseViewModelRow {
    /**
     * 
     * @type {string}
     * @memberof GetHoldingsResponseViewModelRow
     */
    'account_id': string;
    /**
     * 
     * @type {number}
     * @memberof GetHoldingsResponseViewModelRow
     */
    'asset_id': number;
    /**
     * 
     * @type {number}
     * @memberof GetHoldingsResponseViewModelRow
     */
    'units': number;
    /**
     * 
     * @type {number}
     * @memberof GetHoldingsResponseViewModelRow
     */
    'value'?: number | null;
}
/**
 * 
 * @export
 * @interface GetIndividualTransaction
 */
export interface GetIndividualTransaction {
    /**
     * 
     * @type {MetadataLookupTables}
     * @memberof GetIndividualTransaction
     */
    'lookup_tables': MetadataLookupTables;
    /**
     * 
     * @type {RequiredTransaction}
     * @memberof GetIndividualTransaction
     */
    'transaction': RequiredTransaction;
}
/**
 * 
 * @export
 * @interface GetNetWorthHistoryResponse
 */
export interface GetNetWorthHistoryResponse {
    /**
     * 
     * @type {string}
     * @memberof GetNetWorthHistoryResponse
     */
    'range': string;
    /**
     * 
     * @type {Array<NetWorthPoint>}
     * @memberof GetNetWorthHistoryResponse
     */
    'sums': Array<NetWorthPoint>;
}
/**
 * 
 * @export
 * @interface GetPortfolioOverview
 */
export interface GetPortfolioOverview {
    /**
     * 
     * @type {HoldingsMetadataLookupTables}
     * @memberof GetPortfolioOverview
     */
    'lookup_tables': HoldingsMetadataLookupTables;
    /**
     * 
     * @type {PortfolioOverview}
     * @memberof GetPortfolioOverview
     */
    'portfolios': PortfolioOverview;
}
/**
 * 
 * @export
 * @interface GetPropertiesResponse
 */
export interface GetPropertiesResponse {
    /**
     * 
     * @type {Array<IdentifiableProperty>}
     * @memberof GetPropertiesResponse
     */
    'properties': Array<IdentifiableProperty>;
}
/**
 * 
 * @export
 * @interface GetQuickUploadMatchesResponse
 */
export interface GetQuickUploadMatchesResponse {
    /**
     * 
     * @type {MetadataLookupTables}
     * @memberof GetQuickUploadMatchesResponse
     */
    'lookup_tables': MetadataLookupTables;
    /**
     * 
     * @type {Array<IdentifiableTransaction>}
     * @memberof GetQuickUploadMatchesResponse
     */
    'matches': Array<IdentifiableTransaction>;
}
/**
 * 
 * @export
 * @interface GetSyncCheckpointResponse
 */
export interface GetSyncCheckpointResponse {
    /**
     * 
     * @type {any}
     * @memberof GetSyncCheckpointResponse
     */
    'cursor'?: any;
    /**
     * 
     * @type {string}
     * @memberof GetSyncCheckpointResponse
     */
    'synced_through'?: string | null;
}
/**
 * 
 * @export
 * @interface GetUserAssetPairResponse
 */
export interface GetUserAssetPairResponse {
    /**
     * 
     * @type {AssetIdentifiableAssetType}
     * @memberof GetUserAssetPairResponse
     */
    'main_asset': AssetIdentifiableAssetType;
    /**
     * 
     * @type {AssetPairMetadata}
     * @memberof GetUserAssetPairResponse
     */
    'metadata'?: AssetPairMetadata | null;
    /**
     * 
     * @type {AssetIdentifiableAssetType}
     * @memberof GetUserAssetPairResponse
     */
    'reference_asset': AssetIdentifiableAssetType;
    /**
     * 
     * @type {UserAssetPairMetadata}
     * @memberof GetUserAssetPairResponse
     */
    'user_metadata'?: UserAssetPairMetadata | null;
}
/**
 * 
 * @export
 * @interface GetUserAssetsResponse
 */
export interface GetUserAssetsResponse {
    /**
     * 
     * @type {AssetLookupTables}
     * @memberof GetUserAssetsResponse
     */
    'lookup_tables': AssetLookupTables;
    /**
     * 
     * @type {Array<AssetAssetRequiredAssetTypeIdWithId>}
     * @memberof GetUserAssetsResponse
     */
    'results': Array<AssetAssetRequiredAssetTypeIdWithId>;
}
/**
 * 
 * @export
 * @interface GroupTransactionItem
 */
export interface GroupTransactionItem {
    /**
     * Overall category of whole group
     * @type {number}
     * @memberof GroupTransactionItem
     */
    'category_id': number;
    /**
     * Unrelated to individual transactions date which represent when the collection of transactions occurred
     * @type {number}
     * @memberof GroupTransactionItem
     */
    'date': number;
    /**
     * Overall description of whole group
     * @type {string}
     * @memberof GroupTransactionItem
     */
    'description': string;
    /**
     * All subtractions grouped into this group
     * @type {Array<RequiredIdentifiableTransaction>}
     * @memberof GroupTransactionItem
     */
    'transactions': Array<RequiredIdentifiableTransaction>;
    /**
     * 
     * @type {string}
     * @memberof GroupTransactionItem
     */
    'group_id': string;
    /**
     * 
     * @type {string}
     * @memberof GroupTransactionItem
     */
    'item_type': GroupTransactionItemItemTypeEnum;
}

export const GroupTransactionItemItemTypeEnum = {
    Group: 'group'
} as const;

export type GroupTransactionItemItemTypeEnum = typeof GroupTransactionItemItemTypeEnum[keyof typeof GroupTransactionItemItemTypeEnum];

/**
 * 
 * @export
 * @interface HoldingsMetadataLookupTables
 */
export interface HoldingsMetadataLookupTables {
    /**
     * 
     * @type {Array<AccountAccountAccountTypeIdWithId>}
     * @memberof HoldingsMetadataLookupTables
     */
    'accounts': Array<AccountAccountAccountTypeIdWithId>;
    /**
     * 
     * @type {Array<AssetAssetRequiredAssetTypeIdWithId>}
     * @memberof HoldingsMetadataLookupTables
     */
    'assets': Array<AssetAssetRequiredAssetTypeIdWithId>;
}
/**
 * 
 * @export
 * @interface IdentifiableCategoryIdentifiableCategoryType
 */
export interface IdentifiableCategoryIdentifiableCategoryType {
    /**
     * Category name
     * @type {string}
     * @memberof IdentifiableCategoryIdentifiableCategoryType
     */
    'category': string;
    /**
     * 
     * @type {CategoryType}
     * @memberof IdentifiableCategoryIdentifiableCategoryType
     */
    'category_type': CategoryType;
    /**
     * Icon identifier for the category
     * @type {string}
     * @memberof IdentifiableCategoryIdentifiableCategoryType
     */
    'icon': string;
    /**
     * Whether this is a global category available to all users
     * @type {boolean}
     * @memberof IdentifiableCategoryIdentifiableCategoryType
     */
    'is_global': boolean;
    /**
     * Whether this is a system category that cannot be modified
     * @type {boolean}
     * @memberof IdentifiableCategoryIdentifiableCategoryType
     */
    'is_system': boolean;
    /**
     * Unique identifier for the category
     * @type {number}
     * @memberof IdentifiableCategoryIdentifiableCategoryType
     */
    'id': number;
}
/**
 * 
 * @export
 * @interface IdentifiableConversationResponse
 */
export interface IdentifiableConversationResponse {
    /**
     * 
     * @type {string}
     * @memberof IdentifiableConversationResponse
     */
    'created_at': string;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableConversationResponse
     */
    'id': string;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableConversationResponse
     */
    'title'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableConversationResponse
     */
    'updated_at': string;
}
/**
 * 
 * @export
 * @interface IdentifiableExport
 */
export interface IdentifiableExport {
    /**
     * 
     * @type {string}
     * @memberof IdentifiableExport
     */
    'created_at': string;
    /**
     * 
     * @type {ExportFormat}
     * @memberof IdentifiableExport
     */
    'format': ExportFormat;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableExport
     */
    'id': string;
    /**
     * 
     * @type {number}
     * @memberof IdentifiableExport
     */
    'size_bytes': number;
}


/**
 * A single account-asset-entry in a transaction.  The generic parameter `A` determines the amount type: - `Amount` – unvalidated (default, used in response models & macro-generated enums) - `PositiveAmount` – must be > 0, validated at parse time - `NegativeAmount` – must be < 0, validated at parse time - `NonZeroAmount` – must not be 0, validated at parse time
 * @export
 * @interface IdentifiableHeldTransaction
 */
export interface IdentifiableHeldTransaction {
    /**
     * The id of an account for which the entry is related.
     * @type {string}
     * @memberof IdentifiableHeldTransaction
     */
    'account_id': string;
    /**
     * The number of units of the asset that were added or removed from the account.
     * @type {number}
     * @memberof IdentifiableHeldTransaction
     */
    'amount': number;
    /**
     * The id of an asset in the account for which the entry is related.
     * @type {number}
     * @memberof IdentifiableHeldTransaction
     */
    'asset_id': number;
    /**
     * 
     * @type {Array<IdentifiableTransaction>}
     * @memberof IdentifiableHeldTransaction
     */
    'candidates': Array<IdentifiableTransaction>;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableHeldTransaction
     */
    'date': string;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableHeldTransaction
     */
    'description': string;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableHeldTransaction
     */
    'id': string;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableHeldTransaction
     */
    'provider_kind': string;
}
/**
 * @type IdentifiableImportAsk
 * An ambiguity the engine could not resolve on its own. Tagged by `kind`; each kind carries its own evidence and choice menu.
 * @export
 */
export type IdentifiableImportAsk = { kind: 'account_mapping' } & AccountMappingAsk | { kind: 'asset_mapping' } & AssetMappingAsk | { kind: 'no_checkpoint' } & NoCheckpointAsk;

/**
 * 
 * @export
 * @interface IdentifiableImportFile
 */
export interface IdentifiableImportFile {
    /**
     * 
     * @type {string}
     * @memberof IdentifiableImportFile
     */
    'created_at': string;
    /**
     * Set when every date of the file reads both day-first and month-first and nothing in it settles which: the order they are read in. The file can be read again in the other one.
     * @type {string}
     * @memberof IdentifiableImportFile
     */
    'date_order'?: IdentifiableImportFileDateOrderEnum | null;
    /**
     * Set when the file failed to parse.
     * @type {string}
     * @memberof IdentifiableImportFile
     */
    'error_message'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableImportFile
     */
    'file_id': string;
    /**
     * Set when the file paused on AI budget exhaustion rather than a real failure.
     * @type {string}
     * @memberof IdentifiableImportFile
     */
    'paused_until'?: string | null;
    /**
     * How many ledger transactions this file is recorded on; zero until the import is applied.
     * @type {number}
     * @memberof IdentifiableImportFile
     */
    'recorded_transactions': number;
    /**
     * 
     * @type {ImportFileStatus}
     * @memberof IdentifiableImportFile
     */
    'status': ImportFileStatus;
}

export const IdentifiableImportFileDateOrderEnum = {
    DayFirst: 'day_first',
    MonthFirst: 'month_first'
} as const;

export type IdentifiableImportFileDateOrderEnum = typeof IdentifiableImportFileDateOrderEnum[keyof typeof IdentifiableImportFileDateOrderEnum];

/**
 * A parsed row that cannot be staged yet — an asset, account, or interpretation it depends on is unresolved. Read-only: it is unblocked by answering the asks in `blocked_by`, after which it moves to the staged items list.
 * @export
 * @interface IdentifiableImportPendingTransaction
 */
export interface IdentifiableImportPendingTransaction {
    /**
     * 
     * @type {string}
     * @memberof IdentifiableImportPendingTransaction
     */
    'account_ref': string;
    /**
     * Ask keys that must be answered before this row can be staged.
     * @type {Array<string>}
     * @memberof IdentifiableImportPendingTransaction
     */
    'blocked_by': Array<string>;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableImportPendingTransaction
     */
    'date': string;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableImportPendingTransaction
     */
    'description'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableImportPendingTransaction
     */
    'id': string;
    /**
     * 
     * @type {Array<PendingLeg>}
     * @memberof IdentifiableImportPendingTransaction
     */
    'legs': Array<PendingLeg>;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableImportPendingTransaction
     */
    'source_id': string;
}
/**
 * 
 * @export
 * @interface IdentifiableImportSessionResponse
 */
export interface IdentifiableImportSessionResponse {
    /**
     * 
     * @type {Array<string>}
     * @memberof IdentifiableImportSessionResponse
     */
    'accounts': Array<string>;
    /**
     * 
     * @type {ImportClassification}
     * @memberof IdentifiableImportSessionResponse
     */
    'classification': ImportClassification;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableImportSessionResponse
     */
    'created_at': string;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableImportSessionResponse
     */
    'id': string;
    /**
     * 
     * @type {ImportSessionStatus}
     * @memberof IdentifiableImportSessionResponse
     */
    'status': ImportSessionStatus;
}


/**
 * @type IdentifiableImportSource
 * @export
 */
export type IdentifiableImportSource = { kind: 'bank_account' } & ImportBankAccountSource | { kind: 'file' } & ImportFileSource;

/**
 * 
 * @export
 * @interface IdentifiableMessageResponse
 */
export interface IdentifiableMessageResponse {
    /**
     * 
     * @type {any}
     * @memberof IdentifiableMessageResponse
     */
    'content': any;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableMessageResponse
     */
    'created_at': string;
    /**
     * 
     * @type {Array<string>}
     * @memberof IdentifiableMessageResponse
     */
    'file_ids': Array<string>;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableMessageResponse
     */
    'id': string;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableMessageResponse
     */
    'role': string;
}
/**
 * 
 * @export
 * @interface IdentifiableProperty
 */
export interface IdentifiableProperty {
    /**
     * 
     * @type {string}
     * @memberof IdentifiableProperty
     */
    'account_id': string;
    /**
     * 
     * @type {number}
     * @memberof IdentifiableProperty
     */
    'asset_id': number;
    /**
     * 
     * @type {number}
     * @memberof IdentifiableProperty
     */
    'currency_asset_id': number;
    /**
     * 
     * @type {PropertyKind}
     * @memberof IdentifiableProperty
     */
    'kind': PropertyKind;
    /**
     * 
     * @type {Array<string>}
     * @memberof IdentifiableProperty
     */
    'loan_account_ids': Array<string>;
    /**
     * Account name
     * @type {string}
     * @memberof IdentifiableProperty
     */
    'name': string;
    /**
     * Ownership share. Must be > 0 and <= 1.
     * @type {number}
     * @memberof IdentifiableProperty
     */
    'ownership_share': number;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableProperty
     */
    'property_id': string;
}


/**
 * 
 * @export
 * @interface IdentifiableQuickUploadResponse
 */
export interface IdentifiableQuickUploadResponse {
    /**
     * 
     * @type {string}
     * @memberof IdentifiableQuickUploadResponse
     */
    'created_at': string;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableQuickUploadResponse
     */
    'id': string;
    /**
     * 
     * @type {any}
     * @memberof IdentifiableQuickUploadResponse
     */
    'proposal_data'?: any;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableQuickUploadResponse
     */
    'proposal_type'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableQuickUploadResponse
     */
    'source_file_id': string;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableQuickUploadResponse
     */
    'status': string;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableQuickUploadResponse
     */
    'updated_at': string;
}
/**
 * 
 * @export
 * @interface IdentifiableStagedTransaction
 */
export interface IdentifiableStagedTransaction {
    /**
     * Set on an `amend` row that can\'t be written. Apply refuses the import until the row\'s pin is released.
     * @type {string}
     * @memberof IdentifiableStagedTransaction
     */
    'amend_refusal'?: IdentifiableStagedTransactionAmendRefusalEnum | null;
    /**
     * On a `delete` row, the `not_on_statement` answer that made it; answering `keep` on this key removes the row.
     * @type {string}
     * @memberof IdentifiableStagedTransaction
     */
    'ask_key'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof IdentifiableStagedTransaction
     */
    'id': string;
    /**
     * 
     * @type {ImportItemKind}
     * @memberof IdentifiableStagedTransaction
     */
    'kind': ImportItemKind;
    /**
     * Transactions this row may duplicate, best first. Empty unless the match was too uncertain to decide alone.
     * @type {Array<ImportNearMissCandidate>}
     * @memberof IdentifiableStagedTransaction
     */
    'near_miss_candidates': Array<ImportNearMissCandidate>;
    /**
     * Ledger transactions typed one by one that the user said are this row\'s payment. Apply groups them; `auto` takes the answer back.
     * @type {Array<string>}
     * @memberof IdentifiableStagedTransaction
     */
    'parts': Array<string>;
    /**
     * 
     * @type {Array<string>}
     * @memberof IdentifiableStagedTransaction
     */
    'source_ids': Array<string>;
    /**
     * The typed transaction this row will write to the ledger; for `delete` rows, the ledger transaction being removed. Its `transaction_id` is the target for `amend`/`delete`, the matched transaction for `skip`, and empty for `add` until apply writes it.
     * @type {IdentifiableTransaction}
     * @memberof IdentifiableStagedTransaction
     */
    'transaction': IdentifiableTransaction;
    /**
     * 
     * @type {ImportItemVerb}
     * @memberof IdentifiableStagedTransaction
     */
    'verb': ImportItemVerb;
    /**
     * 
     * @type {boolean}
     * @memberof IdentifiableStagedTransaction
     */
    'verb_locked': boolean;
}

export const IdentifiableStagedTransactionAmendRefusalEnum = {
    TargetGone: 'target_gone',
    NotOneEntry: 'not_one_entry',
    Unreadable: 'unreadable'
} as const;

export type IdentifiableStagedTransactionAmendRefusalEnum = typeof IdentifiableStagedTransactionAmendRefusalEnum[keyof typeof IdentifiableStagedTransactionAmendRefusalEnum];

/**
 * @type IdentifiableTransaction
 * @export
 */
export type IdentifiableTransaction = { type: 'account_fees' } & AccountFeesIdentifiableTransaction | { type: 'asset_balance_transfer' } & AssetBalanceTransferIdentifiableTransaction | { type: 'asset_dividend' } & AssetDividendIdentifiableTransaction | { type: 'asset_purchase' } & AssetPurchaseIdentifiableTransaction | { type: 'asset_sale' } & AssetSaleIdentifiableTransaction | { type: 'asset_trade' } & AssetTradeIdentifiableTransaction | { type: 'asset_transfer_in' } & AssetTransferInIdentifiableTransaction | { type: 'asset_transfer_out' } & AssetTransferOutIdentifiableTransaction | { type: 'cash_balance_transfer' } & CashBalanceTransferIdentifiableTransaction | { type: 'cash_dividend' } & CashDividendIdentifiableTransaction | { type: 'cash_transfer_in' } & CashTransferInIdentifiableTransaction | { type: 'cash_transfer_out' } & CashTransferOutIdentifiableTransaction | { type: 'regular' } & RegularIdentifiableTransaction;

/**
 * @type ImportAnswer
 * One answer per ask kind; the flattened `choice` enum carries any data the chosen decision needs, so no field is ever optional. The kind must match the `ask_key` prefix of the ask being answered.
 * @export
 */
export type ImportAnswer = { kind: 'account_mapping' } & AccountMappingAnswer | { kind: 'asset_mapping' } & AssetMappingAnswer | { kind: 'no_checkpoint' } & NoCheckpointAnswer | { kind: 'not_on_statement' } & NotOnStatementAnswer;

/**
 * 
 * @export
 * @enum {string}
 */

export const ImportAskChoice = {
    Map: 'map',
    Exclude: 'exclude',
    EnterBalance: 'enter_balance'
} as const;

export type ImportAskChoice = typeof ImportAskChoice[keyof typeof ImportAskChoice];


/**
 * A period in which the difference from the statement moved.
 * @export
 * @interface ImportBalanceChange
 */
export interface ImportBalanceChange {
    /**
     * 
     * @type {string}
     * @memberof ImportBalanceChange
     */
    'after': string;
    /**
     * A possible duplicate dated in the period is still open. Answering it may settle the difference, so no adjustment is offered until then.
     * @type {boolean}
     * @memberof ImportBalanceChange
     */
    'awaits_answer': boolean;
    /**
     * 
     * @type {string}
     * @memberof ImportBalanceChange
     */
    'change': string;
    /**
     * A ledger transaction in `unlisted` explains it. When none does, the items hold an `adjustment` row that would close it, unless `after` and `through` are the same moment: then two statements disagree about one balance, and no row can close that.
     * @type {boolean}
     * @memberof ImportBalanceChange
     */
    'explained': boolean;
    /**
     * The difference from the statement at the end of the period.
     * @type {string}
     * @memberof ImportBalanceChange
     */
    'off_by': string;
    /**
     * 
     * @type {string}
     * @memberof ImportBalanceChange
     */
    'through': string;
}
/**
 * 
 * @export
 * @interface ImportBalanceCheck
 */
export interface ImportBalanceCheck {
    /**
     * 
     * @type {string}
     * @memberof ImportBalanceCheck
     */
    'account_id': string;
    /**
     * 
     * @type {number}
     * @memberof ImportBalanceCheck
     */
    'asset_id': number;
    /**
     * 
     * @type {number}
     * @memberof ImportBalanceCheck
     */
    'balances_checked': number;
    /**
     * 
     * @type {Array<ImportBalanceChange>}
     * @memberof ImportBalanceCheck
     */
    'changes': Array<ImportBalanceChange>;
    /**
     * The difference at the last balance, with this proposal applied.
     * @type {string}
     * @memberof ImportBalanceCheck
     */
    'final_off_by': string;
    /**
     * 
     * @type {string}
     * @memberof ImportBalanceCheck
     */
    'first_date': string;
    /**
     * 
     * @type {string}
     * @memberof ImportBalanceCheck
     */
    'last_date': string;
    /**
     * The difference at the first balance: what the ledger holds by then that the statement\'s rows and its starting balance don\'t account for.
     * @type {string}
     * @memberof ImportBalanceCheck
     */
    'starting_off_by': string;
    /**
     * In the ledger but not on the statement: the usual reason a balance is off.
     * @type {Array<ImportUnlistedMovement>}
     * @memberof ImportBalanceCheck
     */
    'unlisted': Array<ImportUnlistedMovement>;
}
/**
 * 
 * @export
 * @interface ImportBalanceChecks
 */
export interface ImportBalanceChecks {
    /**
     * 
     * @type {Array<ImportBalanceCheck>}
     * @memberof ImportBalanceChecks
     */
    'checks': Array<ImportBalanceCheck>;
    /**
     * 
     * @type {Array<ImportEnteredBalance>}
     * @memberof ImportBalanceChecks
     */
    'entered': Array<ImportEnteredBalance>;
    /**
     * Accounts and assets that were compared with nothing: rows without a stated balance, or a stated figure that can\'t be compared, such as a market value.
     * @type {number}
     * @memberof ImportBalanceChecks
     */
    'unchecked': number;
}
/**
 * 
 * @export
 * @interface ImportBankAccountSource
 */
export interface ImportBankAccountSource {
    /**
     * 
     * @type {string}
     * @memberof ImportBankAccountSource
     */
    'account_number_last4'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ImportBankAccountSource
     */
    'binding_id': string;
    /**
     * 
     * @type {string}
     * @memberof ImportBankAccountSource
     */
    'created_at': string;
    /**
     * 
     * @type {string}
     * @memberof ImportBankAccountSource
     */
    'currency'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ImportBankAccountSource
     */
    'display_name'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ImportBankAccountSource
     */
    'id': string;
    /**
     * 
     * @type {string}
     * @memberof ImportBankAccountSource
     */
    'kind': ImportBankAccountSourceKindEnum;
    /**
     * 
     * @type {string}
     * @memberof ImportBankAccountSource
     */
    'provider_kind': string;
    /**
     * 
     * @type {number}
     * @memberof ImportBankAccountSource
     */
    'recorded_transactions': number;
}

export const ImportBankAccountSourceKindEnum = {
    BankAccount: 'bank_account'
} as const;

export type ImportBankAccountSourceKindEnum = typeof ImportBankAccountSourceKindEnum[keyof typeof ImportBankAccountSourceKindEnum];

/**
 * 
 * @export
 * @interface ImportClassification
 */
export interface ImportClassification {
    /**
     * 
     * @type {string}
     * @memberof ImportClassification
     */
    'error_message'?: string | null;
    /**
     * 
     * @type {ImportClassificationStatus}
     * @memberof ImportClassification
     */
    'status': ImportClassificationStatus;
}


/**
 * 
 * @export
 * @enum {string}
 */

export const ImportClassificationStatus = {
    NotStarted: 'not_started',
    Waiting: 'waiting',
    Running: 'running',
    Classified: 'classified',
    Failed: 'failed'
} as const;

export type ImportClassificationStatus = typeof ImportClassificationStatus[keyof typeof ImportClassificationStatus];


/**
 * How dates written in digits are read: `03/11` is 3 November day-first, 11 March month-first.
 * @export
 * @enum {string}
 */

export const ImportDateOrder = {
    DayFirst: 'day_first',
    MonthFirst: 'month_first'
} as const;

export type ImportDateOrder = typeof ImportDateOrder[keyof typeof ImportDateOrder];


/**
 * A balance the user entered for a position no file states one for. It is checked like a printed closing balance; answering its `no_checkpoint` ask again replaces it.
 * @export
 * @interface ImportEnteredBalance
 */
export interface ImportEnteredBalance {
    /**
     * 
     * @type {string}
     * @memberof ImportEnteredBalance
     */
    'account_id': string;
    /**
     * The day a new answer is for: the position\'s last row now.
     * @type {string}
     * @memberof ImportEnteredBalance
     */
    'as_of_date': string;
    /**
     * 
     * @type {string}
     * @memberof ImportEnteredBalance
     */
    'ask_key': string;
    /**
     * 
     * @type {number}
     * @memberof ImportEnteredBalance
     */
    'asset_id': number;
    /**
     * The day the balance was entered for.
     * @type {string}
     * @memberof ImportEnteredBalance
     */
    'date': string;
    /**
     * 
     * @type {string}
     * @memberof ImportEnteredBalance
     */
    'quantity': string;
}
/**
 * 
 * @export
 * @interface ImportFileSource
 */
export interface ImportFileSource {
    /**
     * 
     * @type {string}
     * @memberof ImportFileSource
     */
    'created_at': string;
    /**
     * How dates written in digits are read: `03/11` is 3 November day-first, 11 March month-first.
     * @type {string}
     * @memberof ImportFileSource
     */
    'date_order'?: ImportFileSourceDateOrderEnum | null;
    /**
     * 
     * @type {string}
     * @memberof ImportFileSource
     */
    'error_message'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ImportFileSource
     */
    'file_id': string;
    /**
     * 
     * @type {string}
     * @memberof ImportFileSource
     */
    'id': string;
    /**
     * 
     * @type {string}
     * @memberof ImportFileSource
     */
    'kind': ImportFileSourceKindEnum;
    /**
     * 
     * @type {string}
     * @memberof ImportFileSource
     */
    'paused_until'?: string | null;
    /**
     * 
     * @type {number}
     * @memberof ImportFileSource
     */
    'recorded_transactions': number;
    /**
     * 
     * @type {ImportFileStatus}
     * @memberof ImportFileSource
     */
    'status': ImportFileStatus;
}

export const ImportFileSourceDateOrderEnum = {
    DayFirst: 'day_first',
    MonthFirst: 'month_first'
} as const;

export type ImportFileSourceDateOrderEnum = typeof ImportFileSourceDateOrderEnum[keyof typeof ImportFileSourceDateOrderEnum];
export const ImportFileSourceKindEnum = {
    File: 'file'
} as const;

export type ImportFileSourceKindEnum = typeof ImportFileSourceKindEnum[keyof typeof ImportFileSourceKindEnum];

/**
 * 
 * @export
 * @enum {string}
 */

export const ImportFileStatus = {
    Pending: 'pending',
    Processing: 'processing',
    Parsed: 'parsed',
    Failed: 'failed'
} as const;

export type ImportFileStatus = typeof ImportFileStatus[keyof typeof ImportFileStatus];


/**
 * 
 * @export
 * @enum {string}
 */

export const ImportItemKind = {
    Movement: 'movement',
    StartingBalance: 'starting_balance',
    JoinedTransfer: 'joined_transfer',
    Adjustment: 'adjustment'
} as const;

export type ImportItemKind = typeof ImportItemKind[keyof typeof ImportItemKind];


/**
 * 
 * @export
 * @enum {string}
 */

export const ImportItemVerb = {
    Add: 'add',
    Amend: 'amend',
    Delete: 'delete',
    Skip: 'skip'
} as const;

export type ImportItemVerb = typeof ImportItemVerb[keyof typeof ImportItemVerb];


/**
 * The user\'s pin for staged rows. `auto` releases the rows back to the engine\'s own derivation. Amend and delete are not pinnable — their targets are chosen by matching and confirmed through asks.
 * @export
 * @enum {string}
 */

export const ImportItemVerbOverride = {
    Auto: 'auto',
    Skip: 'skip',
    Add: 'add',
    Apart: 'apart'
} as const;

export type ImportItemVerbOverride = typeof ImportItemVerbOverride[keyof typeof ImportItemVerbOverride];


/**
 * 
 * @export
 * @interface ImportItemsResponse
 */
export interface ImportItemsResponse {
    /**
     * Absent while questions are open, because the lines they hold back would read as missing.
     * @type {ImportBalanceChecks}
     * @memberof ImportItemsResponse
     */
    'balance_checks'?: ImportBalanceChecks | null;
    /**
     * Identifies this exact proposal; apply sends it back and is refused if the proposal changed.
     * @type {string}
     * @memberof ImportItemsResponse
     */
    'fingerprint'?: string | null;
    /**
     * 
     * @type {Array<IdentifiableStagedTransaction>}
     * @memberof ImportItemsResponse
     */
    'items': Array<IdentifiableStagedTransaction>;
    /**
     * 
     * @type {MetadataLookupTables}
     * @memberof ImportItemsResponse
     */
    'lookup_tables': MetadataLookupTables;
    /**
     * Credit card, mortgage and loan accounts with a statement that printed what is owed as a positive amount: its amounts and balances are read the other way round.
     * @type {Array<string>}
     * @memberof ImportItemsResponse
     */
    'read_as_owed': Array<string>;
    /**
     * False until the session\'s lines are classified, including after a failed classification; the list is then empty.
     * @type {boolean}
     * @memberof ImportItemsResponse
     */
    'ready': boolean;
    /**
     * 
     * @type {Array<ImportUnstageableGroup>}
     * @memberof ImportItemsResponse
     */
    'unstageable': Array<ImportUnstageableGroup>;
}
/**
 * 
 * @export
 * @interface ImportNearMissCandidate
 */
export interface ImportNearMissCandidate {
    /**
     * 
     * @type {string}
     * @memberof ImportNearMissCandidate
     */
    'account_id'?: string | null;
    /**
     * True when picking this one replaces its amount with the statement\'s.
     * @type {boolean}
     * @memberof ImportNearMissCandidate
     */
    'amend': boolean;
    /**
     * 
     * @type {number}
     * @memberof ImportNearMissCandidate
     */
    'asset_id': number;
    /**
     * True when a bank feed or statement has already reported this transaction.
     * @type {boolean}
     * @memberof ImportNearMissCandidate
     */
    'confirmed': boolean;
    /**
     * 
     * @type {string}
     * @memberof ImportNearMissCandidate
     */
    'date': string;
    /**
     * 
     * @type {string}
     * @memberof ImportNearMissCandidate
     */
    'description'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ImportNearMissCandidate
     */
    'id': string;
    /**
     * False when the match is another row of this import rather than a recorded transaction.
     * @type {boolean}
     * @memberof ImportNearMissCandidate
     */
    'in_ledger': boolean;
    /**
     * True when the transaction has no entry for another movement of this row, so picking it leaves that movement unrecorded.
     * @type {boolean}
     * @memberof ImportNearMissCandidate
     */
    'leaves_movement_unrecorded': boolean;
    /**
     * Transactions typed one by one that together are this row\'s payment. Picking the candidate groups them when the import is applied.
     * @type {Array<ImportNearMissPart>}
     * @memberof ImportNearMissCandidate
     */
    'parts': Array<ImportNearMissPart>;
    /**
     * 
     * @type {string}
     * @memberof ImportNearMissCandidate
     */
    'quantity': string;
}
/**
 * One of the transactions a `parts` candidate stands for.
 * @export
 * @interface ImportNearMissPart
 */
export interface ImportNearMissPart {
    /**
     * 
     * @type {string}
     * @memberof ImportNearMissPart
     */
    'date': string;
    /**
     * 
     * @type {string}
     * @memberof ImportNearMissPart
     */
    'description'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ImportNearMissPart
     */
    'id': string;
    /**
     * 
     * @type {string}
     * @memberof ImportNearMissPart
     */
    'quantity': string;
}
/**
 * What apply would do, summarized. `pending` rows are parsed but not yet staged — they are unblocked by answering asks.
 * @export
 * @interface ImportSessionCounts
 */
export interface ImportSessionCounts {
    /**
     * 
     * @type {number}
     * @memberof ImportSessionCounts
     */
    'add': number;
    /**
     * 
     * @type {number}
     * @memberof ImportSessionCounts
     */
    'amend': number;
    /**
     * 
     * @type {number}
     * @memberof ImportSessionCounts
     */
    'delete': number;
    /**
     * 
     * @type {number}
     * @memberof ImportSessionCounts
     */
    'pending': number;
    /**
     * 
     * @type {number}
     * @memberof ImportSessionCounts
     */
    'skip': number;
    /**
     * False when the proposal could not be built; the staged counts are then zero.
     * @type {boolean}
     * @memberof ImportSessionCounts
     */
    'staged_available': boolean;
    /**
     * 
     * @type {number}
     * @memberof ImportSessionCounts
     */
    'unstageable': number;
}
/**
 * 
 * @export
 * @interface ImportSessionDetailResponse
 */
export interface ImportSessionDetailResponse {
    /**
     * 
     * @type {string}
     * @memberof ImportSessionDetailResponse
     */
    'conversation_id': string;
    /**
     * 
     * @type {ImportSessionCounts}
     * @memberof ImportSessionDetailResponse
     */
    'counts': ImportSessionCounts;
    /**
     * 
     * @type {Array<IdentifiableImportAsk>}
     * @memberof ImportSessionDetailResponse
     */
    'open_asks': Array<IdentifiableImportAsk>;
    /**
     * 
     * @type {ImportSessionResponse}
     * @memberof ImportSessionDetailResponse
     */
    'session': ImportSessionResponse;
    /**
     * 
     * @type {Array<IdentifiableImportSource>}
     * @memberof ImportSessionDetailResponse
     */
    'sources': Array<IdentifiableImportSource>;
}
/**
 * 
 * @export
 * @interface ImportSessionResponse
 */
export interface ImportSessionResponse {
    /**
     * 
     * @type {Array<string>}
     * @memberof ImportSessionResponse
     */
    'accounts': Array<string>;
    /**
     * 
     * @type {ImportClassification}
     * @memberof ImportSessionResponse
     */
    'classification': ImportClassification;
    /**
     * 
     * @type {string}
     * @memberof ImportSessionResponse
     */
    'created_at': string;
    /**
     * 
     * @type {ImportSessionStatus}
     * @memberof ImportSessionResponse
     */
    'status': ImportSessionStatus;
}


/**
 * 
 * @export
 * @enum {string}
 */

export const ImportSessionStatus = {
    Collecting: 'collecting',
    Parsing: 'parsing',
    Reconciling: 'reconciling',
    NeedsInput: 'needs_input',
    ProposalReady: 'proposal_ready',
    Completed: 'completed'
} as const;

export type ImportSessionStatus = typeof ImportSessionStatus[keyof typeof ImportSessionStatus];


/**
 * A ledger transaction no bank feed or statement confirms, dated inside the statement\'s period and matched by none of its rows.
 * @export
 * @interface ImportUnlistedMovement
 */
export interface ImportUnlistedMovement {
    /**
     * Answer `not_on_statement` with this key to delete its transaction when the import is applied. The parts of one split payment share a key. Absent while something vouches for the transaction on another account, or while it may still book on the next statement.
     * @type {string}
     * @memberof ImportUnlistedMovement
     */
    'ask_key'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ImportUnlistedMovement
     */
    'date': string;
    /**
     * Will be deleted on apply, and no longer counts here.
     * @type {boolean}
     * @memberof ImportUnlistedMovement
     */
    'deleting': boolean;
    /**
     * 
     * @type {string}
     * @memberof ImportUnlistedMovement
     */
    'description'?: string | null;
    /**
     * Its amount, or the amounts of all of them between the same two balances, is how much the difference moved there.
     * @type {boolean}
     * @memberof ImportUnlistedMovement
     */
    'explains_difference': boolean;
    /**
     * Dated in the statement\'s last days: the bank may book it on the next statement, so it is not part of the difference yet.
     * @type {boolean}
     * @memberof ImportUnlistedMovement
     */
    'may_book_later': boolean;
    /**
     * Other accounts its transaction moves money on; deleting it removes those too.
     * @type {Array<string>}
     * @memberof ImportUnlistedMovement
     */
    'other_account_ids': Array<string>;
    /**
     * 
     * @type {string}
     * @memberof ImportUnlistedMovement
     */
    'quantity': string;
    /**
     * 
     * @type {string}
     * @memberof ImportUnlistedMovement
     */
    'transaction_id': string;
}
/**
 * 
 * @export
 * @interface ImportUnstageableGroup
 */
export interface ImportUnstageableGroup {
    /**
     * 
     * @type {string}
     * @memberof ImportUnstageableGroup
     */
    'date': string;
    /**
     * 
     * @type {string}
     * @memberof ImportUnstageableGroup
     */
    'description'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ImportUnstageableGroup
     */
    'id': string;
    /**
     * 
     * @type {string}
     * @memberof ImportUnstageableGroup
     */
    'reason': string;
    /**
     * 
     * @type {Array<string>}
     * @memberof ImportUnstageableGroup
     */
    'source_ids': Array<string>;
}
/**
 * 
 * @export
 * @interface IndividualTransactionItem
 */
export interface IndividualTransactionItem extends RequiredIdentifiableTransaction {
    /**
     * 
     * @type {string}
     * @memberof IndividualTransactionItem
     */
    'item_type': IndividualTransactionItemItemTypeEnum;
}

export const IndividualTransactionItemItemTypeEnum = {
    Individual: 'individual'
} as const;

export type IndividualTransactionItemItemTypeEnum = typeof IndividualTransactionItemItemTypeEnum[keyof typeof IndividualTransactionItemItemTypeEnum];

/**
 * 
 * @export
 * @interface IndividualTransactionsPage
 */
export interface IndividualTransactionsPage {
    /**
     * 
     * @type {boolean}
     * @memberof IndividualTransactionsPage
     */
    'has_more': boolean;
    /**
     * 
     * @type {MetadataLookupTables}
     * @memberof IndividualTransactionsPage
     */
    'lookup_tables': MetadataLookupTables;
    /**
     * 
     * @type {string}
     * @memberof IndividualTransactionsPage
     */
    'next_cursor'?: string | null;
    /**
     * 
     * @type {Array<RequiredIdentifiableTransaction>}
     * @memberof IndividualTransactionsPage
     */
    'results': Array<RequiredIdentifiableTransaction>;
    /**
     * 
     * @type {number}
     * @memberof IndividualTransactionsPage
     */
    'total_results'?: number | null;
}
/**
 * 
 * @export
 * @interface IngestStream
 */
export interface IngestStream {
    /**
     * 
     * @type {Array<any>}
     * @memberof IngestStream
     */
    'items': Array<any>;
    /**
     * 
     * @type {string}
     * @memberof IngestStream
     */
    'stream': string;
}
/**
 * 
 * @export
 * @interface IngestTransactionsRequest
 */
export interface IngestTransactionsRequest {
    /**
     * 
     * @type {string}
     * @memberof IngestTransactionsRequest
     */
    'provider_kind': string;
    /**
     * 
     * @type {any}
     * @memberof IngestTransactionsRequest
     */
    'raw_balance': any;
    /**
     * 
     * @type {Array<IngestStream>}
     * @memberof IngestTransactionsRequest
     */
    'streams': Array<IngestStream>;
}
/**
 * 
 * @export
 * @interface IngestTransactionsResponse
 */
export interface IngestTransactionsResponse {
    /**
     * 
     * @type {any}
     * @memberof IngestTransactionsResponse
     */
    'next_cursor'?: any;
    /**
     * 
     * @type {SyncReport}
     * @memberof IngestTransactionsResponse
     */
    'report'?: SyncReport | null;
}
/**
 * 
 * @export
 * @interface ListAspspsResponse
 */
export interface ListAspspsResponse {
    /**
     * 
     * @type {Array<Aspsp>}
     * @memberof ListAspspsResponse
     */
    'aspsps': Array<Aspsp>;
}
/**
 * 
 * @export
 * @interface ListProviderAccountTransactionsResponse
 */
export interface ListProviderAccountTransactionsResponse {
    /**
     * 
     * @type {Array<ProviderAccountTransaction>}
     * @memberof ListProviderAccountTransactionsResponse
     */
    'transactions': Array<ProviderAccountTransaction>;
}
/**
 * 
 * @export
 * @interface ListProviderAccountsResponse
 */
export interface ListProviderAccountsResponse {
    /**
     * 
     * @type {Array<ProviderAccount>}
     * @memberof ListProviderAccountsResponse
     */
    'accounts': Array<ProviderAccount>;
}
/**
 * 
 * @export
 * @interface LoginDetails
 */
export interface LoginDetails {
    /**
     * Password.
     * @type {string}
     * @memberof LoginDetails
     */
    'password': string;
    /**
     * Username.
     * @type {string}
     * @memberof LoginDetails
     */
    'username': string;
}
/**
 * 
 * @export
 * @interface MergeQuickUploadLine
 */
export interface MergeQuickUploadLine {
    /**
     * 
     * @type {number}
     * @memberof MergeQuickUploadLine
     */
    'amount': number;
    /**
     * 
     * @type {number}
     * @memberof MergeQuickUploadLine
     */
    'category_id': number;
    /**
     * Description
     * @type {string}
     * @memberof MergeQuickUploadLine
     */
    'description'?: string | null;
}
/**
 * 
 * @export
 * @interface MergeQuickUploadRequest
 */
export interface MergeQuickUploadRequest {
    /**
     * 
     * @type {number}
     * @memberof MergeQuickUploadRequest
     */
    'category_id': number;
    /**
     * 
     * @type {number}
     * @memberof MergeQuickUploadRequest
     */
    'date': number;
    /**
     * Description
     * @type {string}
     * @memberof MergeQuickUploadRequest
     */
    'description'?: string | null;
    /**
     * 
     * @type {Array<MergeQuickUploadLine>}
     * @memberof MergeQuickUploadRequest
     */
    'lines': Array<MergeQuickUploadLine>;
    /**
     * 
     * @type {string}
     * @memberof MergeQuickUploadRequest
     */
    'transaction_id': string;
}
/**
 * 
 * @export
 * @interface MetadataLookupTables
 */
export interface MetadataLookupTables {
    /**
     * 
     * @type {Array<AccountAccountAccountTypeIdWithId>}
     * @memberof MetadataLookupTables
     */
    'accounts': Array<AccountAccountAccountTypeIdWithId>;
    /**
     * 
     * @type {Array<AssetAssetRequiredAssetTypeIdWithId>}
     * @memberof MetadataLookupTables
     */
    'assets': Array<AssetAssetRequiredAssetTypeIdWithId>;
    /**
     * 
     * @type {Array<CategoryRequiredCategoryTypeIdWithId>}
     * @memberof MetadataLookupTables
     */
    'categories'?: Array<CategoryRequiredCategoryTypeIdWithId>;
}
/**
 * A single net worth data point. Unlike AssetRateViewModel, the rate can be negative (liabilities exceeding assets).
 * @export
 * @interface NetWorthPoint
 */
export interface NetWorthPoint {
    /**
     * 
     * @type {number}
     * @memberof NetWorthPoint
     */
    'date': number;
    /**
     * 
     * @type {number}
     * @memberof NetWorthPoint
     */
    'rate': number;
}
/**
 * 
 * @export
 * @interface NoCheckpointAnswer
 */
export interface NoCheckpointAnswer {
    /**
     * 
     * @type {string}
     * @memberof NoCheckpointAnswer
     */
    'choice': NoCheckpointAnswerChoiceEnum;
    /**
     * 
     * @type {string}
     * @memberof NoCheckpointAnswer
     */
    'quantity': string;
    /**
     * 
     * @type {string}
     * @memberof NoCheckpointAnswer
     */
    'kind': NoCheckpointAnswerKindEnum;
}

export const NoCheckpointAnswerChoiceEnum = {
    EnterBalance: 'enter_balance'
} as const;

export type NoCheckpointAnswerChoiceEnum = typeof NoCheckpointAnswerChoiceEnum[keyof typeof NoCheckpointAnswerChoiceEnum];
export const NoCheckpointAnswerKindEnum = {
    NoCheckpoint: 'no_checkpoint'
} as const;

export type NoCheckpointAnswerKindEnum = typeof NoCheckpointAnswerKindEnum[keyof typeof NoCheckpointAnswerKindEnum];

/**
 * 
 * @export
 * @interface NoCheckpointAsk
 */
export interface NoCheckpointAsk {
    /**
     * 
     * @type {string}
     * @memberof NoCheckpointAsk
     */
    'account_id': string;
    /**
     * 
     * @type {string}
     * @memberof NoCheckpointAsk
     */
    'as_of_date': string;
    /**
     * 
     * @type {string}
     * @memberof NoCheckpointAsk
     */
    'ask_key': string;
    /**
     * 
     * @type {number}
     * @memberof NoCheckpointAsk
     */
    'asset_id': number;
    /**
     * 
     * @type {Array<ImportAskChoice>}
     * @memberof NoCheckpointAsk
     */
    'choices': Array<ImportAskChoice>;
    /**
     * 
     * @type {string}
     * @memberof NoCheckpointAsk
     */
    'kind': NoCheckpointAskKindEnum;
}

export const NoCheckpointAskKindEnum = {
    NoCheckpoint: 'no_checkpoint'
} as const;

export type NoCheckpointAskKindEnum = typeof NoCheckpointAskKindEnum[keyof typeof NoCheckpointAskKindEnum];

/**
 * For a ledger transaction a statement doesn\'t list (the balance checks\' `unlisted`, by its `ask_key`). `delete` removes it when the import is applied; `keep` takes that back.
 * @export
 * @interface NotOnStatementAnswer
 */
export interface NotOnStatementAnswer {
    /**
     * 
     * @type {string}
     * @memberof NotOnStatementAnswer
     */
    'choice': NotOnStatementAnswerChoiceEnum;
    /**
     * 
     * @type {string}
     * @memberof NotOnStatementAnswer
     */
    'kind': NotOnStatementAnswerKindEnum;
}

export const NotOnStatementAnswerChoiceEnum = {
    Keep: 'keep'
} as const;

export type NotOnStatementAnswerChoiceEnum = typeof NotOnStatementAnswerChoiceEnum[keyof typeof NotOnStatementAnswerChoiceEnum];
export const NotOnStatementAnswerKindEnum = {
    NotOnStatement: 'not_on_statement'
} as const;

export type NotOnStatementAnswerKindEnum = typeof NotOnStatementAnswerKindEnum[keyof typeof NotOnStatementAnswerKindEnum];

/**
 * @type NotOnStatementAnswerChoice
 * @export
 */
export type NotOnStatementAnswerChoice = NotOnStatementAnswerChoiceOneOf | NotOnStatementAnswerChoiceOneOf1;

/**
 * 
 * @export
 * @interface NotOnStatementAnswerChoiceOneOf
 */
export interface NotOnStatementAnswerChoiceOneOf {
    /**
     * 
     * @type {string}
     * @memberof NotOnStatementAnswerChoiceOneOf
     */
    'choice': NotOnStatementAnswerChoiceOneOfChoiceEnum;
}

export const NotOnStatementAnswerChoiceOneOfChoiceEnum = {
    Delete: 'delete'
} as const;

export type NotOnStatementAnswerChoiceOneOfChoiceEnum = typeof NotOnStatementAnswerChoiceOneOfChoiceEnum[keyof typeof NotOnStatementAnswerChoiceOneOfChoiceEnum];

/**
 * 
 * @export
 * @interface NotOnStatementAnswerChoiceOneOf1
 */
export interface NotOnStatementAnswerChoiceOneOf1 {
    /**
     * 
     * @type {string}
     * @memberof NotOnStatementAnswerChoiceOneOf1
     */
    'choice': NotOnStatementAnswerChoiceOneOf1ChoiceEnum;
}

export const NotOnStatementAnswerChoiceOneOf1ChoiceEnum = {
    Keep: 'keep'
} as const;

export type NotOnStatementAnswerChoiceOneOf1ChoiceEnum = typeof NotOnStatementAnswerChoiceOneOf1ChoiceEnum[keyof typeof NotOnStatementAnswerChoiceOneOf1ChoiceEnum];

/**
 * 
 * @export
 * @enum {string}
 */

export const OAuthSessionStatus = {
    Completed: 'completed',
    Denied: 'denied'
} as const;

export type OAuthSessionStatus = typeof OAuthSessionStatus[keyof typeof OAuthSessionStatus];


/**
 * A parsed leg awaiting asset resolution. Raw reference on purpose — the row is not a typed transaction until every reference resolves.
 * @export
 * @interface PendingLeg
 */
export interface PendingLeg {
    /**
     * 
     * @type {string}
     * @memberof PendingLeg
     */
    'asset_ref': string;
    /**
     * 
     * @type {string}
     * @memberof PendingLeg
     */
    'fee_type'?: PendingLegFeeTypeEnum | null;
    /**
     * Signed: negative leaves the account.
     * @type {string}
     * @memberof PendingLeg
     */
    'quantity': string;
}

export const PendingLegFeeTypeEnum = {
    Transaction: 'transaction',
    Exchange: 'exchange',
    WithholdingTax: 'withholding_tax'
} as const;

export type PendingLegFeeTypeEnum = typeof PendingLegFeeTypeEnum[keyof typeof PendingLegFeeTypeEnum];

/**
 * 
 * @export
 * @interface PortfolioOverview
 */
export interface PortfolioOverview {
    /**
     * 
     * @type {Array<AssetPortfolio>}
     * @memberof PortfolioOverview
     */
    'asset_portfolios': Array<AssetPortfolio>;
    /**
     * 
     * @type {Array<CashPortfolio>}
     * @memberof PortfolioOverview
     */
    'cash_portfolios': Array<CashPortfolio>;
}
/**
 * 
 * @export
 * @enum {string}
 */

export const PropertyKind = {
    RealEstate: 'real_estate',
    Vehicle: 'vehicle'
} as const;

export type PropertyKind = typeof PropertyKind[keyof typeof PropertyKind];


/**
 * 
 * @export
 * @interface PropertyPurchase
 */
export interface PropertyPurchase {
    /**
     * 
     * @type {number}
     * @memberof PropertyPurchase
     */
    'date': number;
    /**
     * Positive rate (e.g. exchange rate). Must be strictly greater than zero.
     * @type {number}
     * @memberof PropertyPurchase
     */
    'price': number;
}
/**
 * 
 * @export
 * @interface ProviderAccount
 */
export interface ProviderAccount {
    /**
     * 
     * @type {string}
     * @memberof ProviderAccount
     */
    'account_number_last4'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ProviderAccount
     */
    'account_type'?: string | null;
    /**
     * 
     * @type {ProviderAccountBalance}
     * @memberof ProviderAccount
     */
    'balance'?: ProviderAccountBalance | null;
    /**
     * 
     * @type {string}
     * @memberof ProviderAccount
     */
    'currency'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ProviderAccount
     */
    'display_name': string;
    /**
     * 
     * @type {ProviderAccountHistory}
     * @memberof ProviderAccount
     */
    'history': ProviderAccountHistory;
    /**
     * 
     * @type {string}
     * @memberof ProviderAccount
     */
    'provider_account_id': string;
}


/**
 * 
 * @export
 * @interface ProviderAccountBalance
 */
export interface ProviderAccountBalance {
    /**
     * 
     * @type {number}
     * @memberof ProviderAccountBalance
     */
    'amount': number;
    /**
     * 
     * @type {string}
     * @memberof ProviderAccountBalance
     */
    'currency': string;
}
/**
 * 
 * @export
 * @enum {string}
 */

export const ProviderAccountHistory = {
    NotFetched: 'not_fetched',
    Fetching: 'fetching',
    Fetched: 'fetched',
    Failed: 'failed'
} as const;

export type ProviderAccountHistory = typeof ProviderAccountHistory[keyof typeof ProviderAccountHistory];


/**
 * 
 * @export
 * @interface ProviderAccountTransaction
 */
export interface ProviderAccountTransaction {
    /**
     * 
     * @type {number}
     * @memberof ProviderAccountTransaction
     */
    'amount': number;
    /**
     * 
     * @type {string}
     * @memberof ProviderAccountTransaction
     */
    'asset_identifier'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof ProviderAccountTransaction
     */
    'currency': string;
    /**
     * 
     * @type {number}
     * @memberof ProviderAccountTransaction
     */
    'date': number;
    /**
     * 
     * @type {string}
     * @memberof ProviderAccountTransaction
     */
    'description': string;
    /**
     * 
     * @type {number}
     * @memberof ProviderAccountTransaction
     */
    'quantity'?: number | null;
}
/**
 * 
 * @export
 * @interface QuickUploadLookupTables
 */
export interface QuickUploadLookupTables {
    /**
     * 
     * @type {Array<AccountAccountAccountTypeIdWithId>}
     * @memberof QuickUploadLookupTables
     */
    'accounts': Array<AccountAccountAccountTypeIdWithId>;
    /**
     * 
     * @type {Array<AssetAssetRequiredAssetTypeIdWithId>}
     * @memberof QuickUploadLookupTables
     */
    'assets': Array<AssetAssetRequiredAssetTypeIdWithId>;
    /**
     * 
     * @type {Array<CategoryRequiredCategoryTypeIdWithId>}
     * @memberof QuickUploadLookupTables
     */
    'categories': Array<CategoryRequiredCategoryTypeIdWithId>;
}
/**
 * 
 * @export
 * @interface QuickUploadMessageRequest
 */
export interface QuickUploadMessageRequest {
    /**
     * 
     * @type {string}
     * @memberof QuickUploadMessageRequest
     */
    'message': string;
}
/**
 * 
 * @export
 * @interface QuickUploadMessageResponse
 */
export interface QuickUploadMessageResponse {
    /**
     * 
     * @type {string}
     * @memberof QuickUploadMessageResponse
     */
    'status': string;
}
/**
 * 
 * @export
 * @interface QuickUploadResponse
 */
export interface QuickUploadResponse {
    /**
     * 
     * @type {string}
     * @memberof QuickUploadResponse
     */
    'created_at': string;
    /**
     * 
     * @type {QuickUploadLookupTables}
     * @memberof QuickUploadResponse
     */
    'lookup_tables': QuickUploadLookupTables;
    /**
     * 
     * @type {any}
     * @memberof QuickUploadResponse
     */
    'proposal_data'?: any;
    /**
     * 
     * @type {string}
     * @memberof QuickUploadResponse
     */
    'proposal_type'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof QuickUploadResponse
     */
    'source_file_id': string;
    /**
     * 
     * @type {string}
     * @memberof QuickUploadResponse
     */
    'status': string;
    /**
     * 
     * @type {string}
     * @memberof QuickUploadResponse
     */
    'updated_at': string;
}
/**
 * 
 * @export
 * @interface ReadImportFileDatesRequest
 */
export interface ReadImportFileDatesRequest {
    /**
     * 
     * @type {ImportDateOrder}
     * @memberof ReadImportFileDatesRequest
     */
    'date_order': ImportDateOrder;
}


/**
 * 
 * @export
 * @interface RefreshTokenRequest
 */
export interface RefreshTokenRequest {
    /**
     * 
     * @type {string}
     * @memberof RefreshTokenRequest
     */
    'refresh_token': string;
}
/**
 * 
 * @export
 * @interface RegisteredUser
 */
export interface RegisteredUser {
    /**
     * 
     * @type {string}
     * @memberof RegisteredUser
     */
    'id': string;
    /**
     * 
     * @type {string}
     * @memberof RegisteredUser
     */
    'username': string;
}
/**
 * 
 * @export
 * @interface RegularIdentifiableTransaction
 */
export interface RegularIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof RegularIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof RegularIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof RegularIdentifiableTransaction
     */
    'transaction_id': string | null;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof RegularIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * Specific bespoke category id.
     * @type {number}
     * @memberof RegularIdentifiableTransaction
     */
    'category_id': number;
    /**
     * Description of the transaction.
     * @type {string}
     * @memberof RegularIdentifiableTransaction
     */
    'description'?: string | null;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof RegularIdentifiableTransaction
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof RegularIdentifiableTransaction
     */
    'type': RegularIdentifiableTransactionTypeEnum;
}

export const RegularIdentifiableTransactionTypeEnum = {
    Regular: 'regular'
} as const;

export type RegularIdentifiableTransactionTypeEnum = typeof RegularIdentifiableTransactionTypeEnum[keyof typeof RegularIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface RegularRequiredIdentifiableTransaction
 */
export interface RegularRequiredIdentifiableTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof RegularRequiredIdentifiableTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof RegularRequiredIdentifiableTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * 
     * @type {string}
     * @memberof RegularRequiredIdentifiableTransaction
     */
    'transaction_id': string;
    /**
     * Whether the transaction is shown normally, pending review (ghost), or hidden.
     * @type {TransactionVisibility}
     * @memberof RegularRequiredIdentifiableTransaction
     */
    'visibility'?: TransactionVisibility;
    /**
     * Specific bespoke category id.
     * @type {number}
     * @memberof RegularRequiredIdentifiableTransaction
     */
    'category_id': number;
    /**
     * Description of the transaction.
     * @type {string}
     * @memberof RegularRequiredIdentifiableTransaction
     */
    'description'?: string | null;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof RegularRequiredIdentifiableTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof RegularRequiredIdentifiableTransaction
     */
    'type': RegularRequiredIdentifiableTransactionTypeEnum;
}

export const RegularRequiredIdentifiableTransactionTypeEnum = {
    Regular: 'regular'
} as const;

export type RegularRequiredIdentifiableTransactionTypeEnum = typeof RegularRequiredIdentifiableTransactionTypeEnum[keyof typeof RegularRequiredIdentifiableTransactionTypeEnum];

/**
 * 
 * @export
 * @interface RegularRequiredTransaction
 */
export interface RegularRequiredTransaction {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof RegularRequiredTransaction
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithRequiredEntryId>}
     * @memberof RegularRequiredTransaction
     */
    'fees'?: Array<TransactionFeeItemWithRequiredEntryId> | null;
    /**
     * Specific bespoke category id.
     * @type {number}
     * @memberof RegularRequiredTransaction
     */
    'category_id': number;
    /**
     * Description of the transaction.
     * @type {string}
     * @memberof RegularRequiredTransaction
     */
    'description'?: string | null;
    /**
     * 
     * @type {TransactionEntryWithRequiredEntryId}
     * @memberof RegularRequiredTransaction
     */
    'entry': TransactionEntryWithRequiredEntryId;
    /**
     * 
     * @type {string}
     * @memberof RegularRequiredTransaction
     */
    'type': RegularRequiredTransactionTypeEnum;
}

export const RegularRequiredTransactionTypeEnum = {
    Regular: 'regular'
} as const;

export type RegularRequiredTransactionTypeEnum = typeof RegularRequiredTransactionTypeEnum[keyof typeof RegularRequiredTransactionTypeEnum];

/**
 * 
 * @export
 * @interface RegularTransactionInput
 */
export interface RegularTransactionInput {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof RegularTransactionInput
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItem>}
     * @memberof RegularTransactionInput
     */
    'fees'?: Array<TransactionFeeItem> | null;
    /**
     * Specific bespoke category id.
     * @type {number}
     * @memberof RegularTransactionInput
     */
    'category_id': number;
    /**
     * Description of the transaction.
     * @type {string}
     * @memberof RegularTransactionInput
     */
    'description'?: string | null;
    /**
     * 
     * @type {TransactionEntry}
     * @memberof RegularTransactionInput
     */
    'entry': TransactionEntry;
    /**
     * 
     * @type {string}
     * @memberof RegularTransactionInput
     */
    'type': RegularTransactionInputTypeEnum;
}

export const RegularTransactionInputTypeEnum = {
    Regular: 'regular'
} as const;

export type RegularTransactionInputTypeEnum = typeof RegularTransactionInputTypeEnum[keyof typeof RegularTransactionInputTypeEnum];

/**
 * 
 * @export
 * @interface RegularTransactionWithEntryIds
 */
export interface RegularTransactionWithEntryIds {
    /**
     * Date when the transaction occured.
     * @type {number}
     * @memberof RegularTransactionWithEntryIds
     */
    'date': number;
    /**
     * Any other fees related to the transaction, such as transfer or conversion fees.
     * @type {Array<TransactionFeeItemWithEntryId>}
     * @memberof RegularTransactionWithEntryIds
     */
    'fees'?: Array<TransactionFeeItemWithEntryId> | null;
    /**
     * Specific bespoke category id.
     * @type {number}
     * @memberof RegularTransactionWithEntryIds
     */
    'category_id': number;
    /**
     * Description of the transaction.
     * @type {string}
     * @memberof RegularTransactionWithEntryIds
     */
    'description'?: string | null;
    /**
     * 
     * @type {TransactionEntryWithEntryId}
     * @memberof RegularTransactionWithEntryIds
     */
    'entry': TransactionEntryWithEntryId;
    /**
     * 
     * @type {string}
     * @memberof RegularTransactionWithEntryIds
     */
    'type': RegularTransactionWithEntryIdsTypeEnum;
}

export const RegularTransactionWithEntryIdsTypeEnum = {
    Regular: 'regular'
} as const;

export type RegularTransactionWithEntryIdsTypeEnum = typeof RegularTransactionWithEntryIdsTypeEnum[keyof typeof RegularTransactionWithEntryIdsTypeEnum];

/**
 * @type RequiredIdentifiableTransaction
 * @export
 */
export type RequiredIdentifiableTransaction = { type: 'account_fees' } & AccountFeesRequiredIdentifiableTransaction | { type: 'asset_balance_transfer' } & AssetBalanceTransferRequiredIdentifiableTransaction | { type: 'asset_dividend' } & AssetDividendRequiredIdentifiableTransaction | { type: 'asset_purchase' } & AssetPurchaseRequiredIdentifiableTransaction | { type: 'asset_sale' } & AssetSaleRequiredIdentifiableTransaction | { type: 'asset_trade' } & AssetTradeRequiredIdentifiableTransaction | { type: 'asset_transfer_in' } & AssetTransferInRequiredIdentifiableTransaction | { type: 'asset_transfer_out' } & AssetTransferOutRequiredIdentifiableTransaction | { type: 'cash_balance_transfer' } & CashBalanceTransferRequiredIdentifiableTransaction | { type: 'cash_dividend' } & CashDividendRequiredIdentifiableTransaction | { type: 'cash_transfer_in' } & CashTransferInRequiredIdentifiableTransaction | { type: 'cash_transfer_out' } & CashTransferOutRequiredIdentifiableTransaction | { type: 'regular' } & RegularRequiredIdentifiableTransaction;

/**
 * @type RequiredTransaction
 * @export
 */
export type RequiredTransaction = { type: 'account_fees' } & AccountFeesRequiredTransaction | { type: 'asset_balance_transfer' } & AssetBalanceTransferRequiredTransaction | { type: 'asset_dividend' } & AssetDividendRequiredTransaction | { type: 'asset_purchase' } & AssetPurchaseRequiredTransaction | { type: 'asset_sale' } & AssetSaleRequiredTransaction | { type: 'asset_trade' } & AssetTradeRequiredTransaction | { type: 'asset_transfer_in' } & AssetTransferInRequiredTransaction | { type: 'asset_transfer_out' } & AssetTransferOutRequiredTransaction | { type: 'cash_balance_transfer' } & CashBalanceTransferRequiredTransaction | { type: 'cash_dividend' } & CashDividendRequiredTransaction | { type: 'cash_transfer_in' } & CashTransferInRequiredTransaction | { type: 'cash_transfer_out' } & CashTransferOutRequiredTransaction | { type: 'regular' } & RegularRequiredTransaction;

/**
 * 
 * @export
 * @interface SearchCategoriesResponse
 */
export interface SearchCategoriesResponse {
    /**
     * The lookup tables for the results
     * @type {CategoryMetadataLookupTables}
     * @memberof SearchCategoriesResponse
     */
    'lookup_tables': CategoryMetadataLookupTables;
    /**
     * One page of results
     * @type {Array<CategoryRequiredCategoryTypeIdWithId>}
     * @memberof SearchCategoriesResponse
     */
    'results': Array<CategoryRequiredCategoryTypeIdWithId>;
    /**
     * The total number of results available
     * @type {number}
     * @memberof SearchCategoriesResponse
     */
    'total_results': number;
}
/**
 * 
 * @export
 * @enum {string}
 */

export const ServerAuthProvider = {
    Clerk: 'clerk',
    Database: 'database',
    Noauth: 'noauth'
} as const;

export type ServerAuthProvider = typeof ServerAuthProvider[keyof typeof ServerAuthProvider];


/**
 * 
 * @export
 * @interface ServerConfig
 */
export interface ServerConfig {
    /**
     * 
     * @type {ServerAuthProvider}
     * @memberof ServerConfig
     */
    'auth_provider': ServerAuthProvider;
    /**
     * 
     * @type {string}
     * @memberof ServerConfig
     */
    'version': string;
}


/**
 * 
 * @export
 * @interface SetAiFeaturesRequest
 */
export interface SetAiFeaturesRequest {
    /**
     * 
     * @type {boolean}
     * @memberof SetAiFeaturesRequest
     */
    'enabled': boolean;
}
/**
 * 
 * @export
 * @interface SetBaseAssetRequest
 */
export interface SetBaseAssetRequest {
    /**
     * 
     * @type {number}
     * @memberof SetBaseAssetRequest
     */
    'asset_id': number;
}
/**
 * 
 * @export
 * @interface SetImportItemsVerbRequest
 */
export interface SetImportItemsVerbRequest {
    /**
     * With `skip` and a single row: the suggested transaction that row is the same as.
     * @type {string}
     * @memberof SetImportItemsVerbRequest
     */
    'candidate_id'?: string | null;
    /**
     * 
     * @type {Array<string>}
     * @memberof SetImportItemsVerbRequest
     */
    'item_ids': Array<string>;
    /**
     * 
     * @type {ImportItemVerbOverride}
     * @memberof SetImportItemsVerbRequest
     */
    'verb': ImportItemVerbOverride;
}


/**
 * 
 * @export
 * @interface SetOnboardingVersionRequest
 */
export interface SetOnboardingVersionRequest {
    /**
     * 
     * @type {number}
     * @memberof SetOnboardingVersionRequest
     */
    'version': number;
}
/**
 * 
 * @export
 * @interface SetTransactionVisibilityRequest
 */
export interface SetTransactionVisibilityRequest {
    /**
     * 
     * @type {TransactionVisibility}
     * @memberof SetTransactionVisibilityRequest
     */
    'visibility': TransactionVisibility;
}


/**
 * 
 * @export
 * @interface SetTransactionsVisibilityRequest
 */
export interface SetTransactionsVisibilityRequest {
    /**
     * 
     * @type {Array<string>}
     * @memberof SetTransactionsVisibilityRequest
     */
    'transaction_ids': Array<string>;
    /**
     * 
     * @type {TransactionVisibility}
     * @memberof SetTransactionsVisibilityRequest
     */
    'visibility': TransactionVisibility;
}


/**
 * 
 * @export
 * @interface SharedAssetPairMetadata
 */
export interface SharedAssetPairMetadata {
    /**
     * 
     * @type {number}
     * @memberof SharedAssetPairMetadata
     */
    'last_updated': number;
    /**
     * 
     * @type {number}
     * @memberof SharedAssetPairMetadata
     */
    'latest_rate': number;
    /**
     * 
     * @type {number}
     * @memberof SharedAssetPairMetadata
     */
    'volume'?: number | null;
}
/**
 * 
 * @export
 * @interface SharedObject
 */
export interface SharedObject {
    /**
     * 
     * @type {string}
     * @memberof SharedObject
     */
    'choice': SharedObjectChoiceEnum;
}

export const SharedObjectChoiceEnum = {
    Exclude: 'exclude'
} as const;

export type SharedObjectChoiceEnum = typeof SharedObjectChoiceEnum[keyof typeof SharedObjectChoiceEnum];

/**
 * 
 * @export
 * @interface SyncBindingRequest
 */
export interface SyncBindingRequest {
    /**
     * 
     * @type {string}
     * @memberof SyncBindingRequest
     */
    'credential'?: string | null;
}
/**
 * 
 * @export
 * @interface SyncBindingResponse
 */
export interface SyncBindingResponse {
    /**
     * 
     * @type {string}
     * @memberof SyncBindingResponse
     */
    'binding_id': string;
    /**
     * 
     * @type {number}
     * @memberof SyncBindingResponse
     */
    'pages_fetched'?: number | null;
    /**
     * 
     * @type {SyncReport}
     * @memberof SyncBindingResponse
     */
    'report'?: SyncReport | null;
    /**
     * 
     * @type {string}
     * @memberof SyncBindingResponse
     */
    'status': string;
}
/**
 * Outcome counts of one committed sync run — empty (all zeros bar `unchanged`) when the provider had nothing new.
 * @export
 * @interface SyncReport
 */
export interface SyncReport {
    /**
     * 
     * @type {number}
     * @memberof SyncReport
     */
    'amended': number;
    /**
     * 
     * @type {number}
     * @memberof SyncReport
     */
    'attached': number;
    /**
     * 
     * @type {number}
     * @memberof SyncReport
     */
    'conflicts': number;
    /**
     * 
     * @type {number}
     * @memberof SyncReport
     */
    'duplicates': number;
    /**
     * 
     * @type {number}
     * @memberof SyncReport
     */
    'held': number;
    /**
     * 
     * @type {number}
     * @memberof SyncReport
     */
    'new_transactions': number;
    /**
     * 
     * @type {number}
     * @memberof SyncReport
     */
    'pages_projected': number;
    /**
     * 
     * @type {number}
     * @memberof SyncReport
     */
    'unchanged': number;
    /**
     * 
     * @type {number}
     * @memberof SyncReport
     */
    'unresolved': number;
}
/**
 * A single account-asset-entry in a transaction.  The generic parameter `A` determines the amount type: - `Amount` – unvalidated (default, used in response models & macro-generated enums) - `PositiveAmount` – must be > 0, validated at parse time - `NegativeAmount` – must be < 0, validated at parse time - `NonZeroAmount` – must not be 0, validated at parse time
 * @export
 * @interface TransactionEntry
 */
export interface TransactionEntry {
    /**
     * The id of an account for which the entry is related.
     * @type {string}
     * @memberof TransactionEntry
     */
    'account_id': string;
    /**
     * The number of units of the asset that were added or removed from the account.
     * @type {number}
     * @memberof TransactionEntry
     */
    'amount': number;
    /**
     * The id of an asset in the account for which the entry is related.
     * @type {number}
     * @memberof TransactionEntry
     */
    'asset_id': number;
}
/**
 * A single account-asset-entry in a transaction.  The generic parameter `A` determines the amount type: - `Amount` – unvalidated (default, used in response models & macro-generated enums) - `PositiveAmount` – must be > 0, validated at parse time - `NegativeAmount` – must be < 0, validated at parse time - `NonZeroAmount` – must not be 0, validated at parse time
 * @export
 * @interface TransactionEntryWithEntryId
 */
export interface TransactionEntryWithEntryId {
    /**
     * The id of an account for which the entry is related.
     * @type {string}
     * @memberof TransactionEntryWithEntryId
     */
    'account_id': string;
    /**
     * The number of units of the asset that were added or removed from the account.
     * @type {number}
     * @memberof TransactionEntryWithEntryId
     */
    'amount': number;
    /**
     * The id of an asset in the account for which the entry is related.
     * @type {number}
     * @memberof TransactionEntryWithEntryId
     */
    'asset_id': number;
    /**
     * 
     * @type {number}
     * @memberof TransactionEntryWithEntryId
     */
    'entry_id': number | null;
}
/**
 * A single account-asset-entry in a transaction.  The generic parameter `A` determines the amount type: - `Amount` – unvalidated (default, used in response models & macro-generated enums) - `PositiveAmount` – must be > 0, validated at parse time - `NegativeAmount` – must be < 0, validated at parse time - `NonZeroAmount` – must not be 0, validated at parse time
 * @export
 * @interface TransactionEntryWithRequiredEntryId
 */
export interface TransactionEntryWithRequiredEntryId {
    /**
     * The id of an account for which the entry is related.
     * @type {string}
     * @memberof TransactionEntryWithRequiredEntryId
     */
    'account_id': string;
    /**
     * The number of units of the asset that were added or removed from the account.
     * @type {number}
     * @memberof TransactionEntryWithRequiredEntryId
     */
    'amount': number;
    /**
     * The id of an asset in the account for which the entry is related.
     * @type {number}
     * @memberof TransactionEntryWithRequiredEntryId
     */
    'asset_id': number;
    /**
     * 
     * @type {number}
     * @memberof TransactionEntryWithRequiredEntryId
     */
    'entry_id': number;
}
/**
 * A single account-asset-entry in a transaction.  The generic parameter `A` determines the amount type: - `Amount` – unvalidated (default, used in response models & macro-generated enums) - `PositiveAmount` – must be > 0, validated at parse time - `NegativeAmount` – must be < 0, validated at parse time - `NonZeroAmount` – must not be 0, validated at parse time
 * @export
 * @interface TransactionFeeItem
 */
export interface TransactionFeeItem {
    /**
     * The id of an account for which the entry is related.
     * @type {string}
     * @memberof TransactionFeeItem
     */
    'account_id': string;
    /**
     * The number of units of the asset that were added or removed from the account.
     * @type {number}
     * @memberof TransactionFeeItem
     */
    'amount': number;
    /**
     * The id of an asset in the account for which the entry is related.
     * @type {number}
     * @memberof TransactionFeeItem
     */
    'asset_id': number;
    /**
     * The type of fee related to a transaction.
     * @type {TransactionFeeType}
     * @memberof TransactionFeeItem
     */
    'fee_type': TransactionFeeType;
}


/**
 * A single account-asset-entry in a transaction.  The generic parameter `A` determines the amount type: - `Amount` – unvalidated (default, used in response models & macro-generated enums) - `PositiveAmount` – must be > 0, validated at parse time - `NegativeAmount` – must be < 0, validated at parse time - `NonZeroAmount` – must not be 0, validated at parse time
 * @export
 * @interface TransactionFeeItemWithEntryId
 */
export interface TransactionFeeItemWithEntryId {
    /**
     * The id of an account for which the entry is related.
     * @type {string}
     * @memberof TransactionFeeItemWithEntryId
     */
    'account_id': string;
    /**
     * The number of units of the asset that were added or removed from the account.
     * @type {number}
     * @memberof TransactionFeeItemWithEntryId
     */
    'amount': number;
    /**
     * The id of an asset in the account for which the entry is related.
     * @type {number}
     * @memberof TransactionFeeItemWithEntryId
     */
    'asset_id': number;
    /**
     * 
     * @type {number}
     * @memberof TransactionFeeItemWithEntryId
     */
    'entry_id': number | null;
    /**
     * The type of fee related to a transaction.
     * @type {TransactionFeeType}
     * @memberof TransactionFeeItemWithEntryId
     */
    'fee_type': TransactionFeeType;
}


/**
 * A single account-asset-entry in a transaction.  The generic parameter `A` determines the amount type: - `Amount` – unvalidated (default, used in response models & macro-generated enums) - `PositiveAmount` – must be > 0, validated at parse time - `NegativeAmount` – must be < 0, validated at parse time - `NonZeroAmount` – must not be 0, validated at parse time
 * @export
 * @interface TransactionFeeItemWithRequiredEntryId
 */
export interface TransactionFeeItemWithRequiredEntryId {
    /**
     * The id of an account for which the entry is related.
     * @type {string}
     * @memberof TransactionFeeItemWithRequiredEntryId
     */
    'account_id': string;
    /**
     * The number of units of the asset that were added or removed from the account.
     * @type {number}
     * @memberof TransactionFeeItemWithRequiredEntryId
     */
    'amount': number;
    /**
     * The id of an asset in the account for which the entry is related.
     * @type {number}
     * @memberof TransactionFeeItemWithRequiredEntryId
     */
    'asset_id': number;
    /**
     * 
     * @type {number}
     * @memberof TransactionFeeItemWithRequiredEntryId
     */
    'entry_id': number;
    /**
     * The type of fee related to a transaction.
     * @type {TransactionFeeType}
     * @memberof TransactionFeeItemWithRequiredEntryId
     */
    'fee_type': TransactionFeeType;
}


/**
 * 
 * @export
 * @enum {string}
 */

export const TransactionFeeType = {
    Transaction: 'transaction',
    Exchange: 'exchange',
    WithholdingTax: 'withholding_tax'
} as const;

export type TransactionFeeType = typeof TransactionFeeType[keyof typeof TransactionFeeType];


/**
 * 
 * @export
 * @interface TransactionGroupIdentifiableTransactionWithIdentifiableEntries
 */
export interface TransactionGroupIdentifiableTransactionWithIdentifiableEntries {
    /**
     * Overall category of whole group
     * @type {number}
     * @memberof TransactionGroupIdentifiableTransactionWithIdentifiableEntries
     */
    'category_id': number;
    /**
     * Unrelated to individual transactions date which represent when the collection of transactions occurred
     * @type {number}
     * @memberof TransactionGroupIdentifiableTransactionWithIdentifiableEntries
     */
    'date': number;
    /**
     * Overall description of whole group
     * @type {string}
     * @memberof TransactionGroupIdentifiableTransactionWithIdentifiableEntries
     */
    'description': string;
    /**
     * All subtractions grouped into this group
     * @type {Array<IdentifiableTransaction>}
     * @memberof TransactionGroupIdentifiableTransactionWithIdentifiableEntries
     */
    'transactions': Array<IdentifiableTransaction>;
}
/**
 * 
 * @export
 * @interface TransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntries
 */
export interface TransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntries {
    /**
     * Overall category of whole group
     * @type {number}
     * @memberof TransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntries
     */
    'category_id': number;
    /**
     * Unrelated to individual transactions date which represent when the collection of transactions occurred
     * @type {number}
     * @memberof TransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntries
     */
    'date': number;
    /**
     * Overall description of whole group
     * @type {string}
     * @memberof TransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntries
     */
    'description': string;
    /**
     * All subtractions grouped into this group
     * @type {Array<RequiredIdentifiableTransaction>}
     * @memberof TransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntries
     */
    'transactions': Array<RequiredIdentifiableTransaction>;
}
/**
 * 
 * @export
 * @interface TransactionGroupTransactionGroupIdTransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntriesAndId
 */
export interface TransactionGroupTransactionGroupIdTransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntriesAndId {
    /**
     * Overall category of whole group
     * @type {number}
     * @memberof TransactionGroupTransactionGroupIdTransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntriesAndId
     */
    'category_id': number;
    /**
     * Unrelated to individual transactions date which represent when the collection of transactions occurred
     * @type {number}
     * @memberof TransactionGroupTransactionGroupIdTransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntriesAndId
     */
    'date': number;
    /**
     * Overall description of whole group
     * @type {string}
     * @memberof TransactionGroupTransactionGroupIdTransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntriesAndId
     */
    'description': string;
    /**
     * All subtractions grouped into this group
     * @type {Array<RequiredIdentifiableTransaction>}
     * @memberof TransactionGroupTransactionGroupIdTransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntriesAndId
     */
    'transactions': Array<RequiredIdentifiableTransaction>;
    /**
     * 
     * @type {string}
     * @memberof TransactionGroupTransactionGroupIdTransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntriesAndId
     */
    'group_id': string;
}
/**
 * 
 * @export
 * @interface TransactionGroupTransactionWithEntries
 */
export interface TransactionGroupTransactionWithEntries {
    /**
     * Overall category of whole group
     * @type {number}
     * @memberof TransactionGroupTransactionWithEntries
     */
    'category_id': number;
    /**
     * Unrelated to individual transactions date which represent when the collection of transactions occurred
     * @type {number}
     * @memberof TransactionGroupTransactionWithEntries
     */
    'date': number;
    /**
     * Overall description of whole group
     * @type {string}
     * @memberof TransactionGroupTransactionWithEntries
     */
    'description': string;
    /**
     * All subtractions grouped into this group
     * @type {Array<TransactionInput>}
     * @memberof TransactionGroupTransactionWithEntries
     */
    'transactions': Array<TransactionInput>;
}
/**
 * 
 * @export
 * @interface TransactionGroupsPage
 */
export interface TransactionGroupsPage {
    /**
     * 
     * @type {boolean}
     * @memberof TransactionGroupsPage
     */
    'has_more': boolean;
    /**
     * 
     * @type {MetadataLookupTables}
     * @memberof TransactionGroupsPage
     */
    'lookup_tables': MetadataLookupTables;
    /**
     * 
     * @type {string}
     * @memberof TransactionGroupsPage
     */
    'next_cursor'?: string | null;
    /**
     * 
     * @type {Array<TransactionGroupTransactionGroupIdTransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntriesAndId>}
     * @memberof TransactionGroupsPage
     */
    'results': Array<TransactionGroupTransactionGroupIdTransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntriesAndId>;
    /**
     * 
     * @type {number}
     * @memberof TransactionGroupsPage
     */
    'total_results'?: number | null;
}
/**
 * @type TransactionInput
 * @export
 */
export type TransactionInput = { type: 'account_fees' } & AccountFeesTransactionInput | { type: 'asset_balance_transfer' } & AssetBalanceTransferTransactionInput | { type: 'asset_dividend' } & AssetDividendTransactionInput | { type: 'asset_purchase' } & AssetPurchaseTransactionInput | { type: 'asset_sale' } & AssetSaleTransactionInput | { type: 'asset_trade' } & AssetTradeTransactionInput | { type: 'asset_transfer_in' } & AssetTransferInTransactionInput | { type: 'asset_transfer_out' } & AssetTransferOutTransactionInput | { type: 'cash_balance_transfer' } & CashBalanceTransferTransactionInput | { type: 'cash_dividend' } & CashDividendTransactionInput | { type: 'cash_transfer_in' } & CashTransferInTransactionInput | { type: 'cash_transfer_out' } & CashTransferOutTransactionInput | { type: 'regular' } & RegularTransactionInput;

/**
 * 
 * @export
 * @enum {string}
 */

export const TransactionTypeFilter = {
    Regular: 'regular',
    CashTransferOut: 'cash_transfer_out',
    CashTransferIn: 'cash_transfer_in',
    CashDividend: 'cash_dividend',
    AssetTransferOut: 'asset_transfer_out',
    AssetTransferIn: 'asset_transfer_in',
    AssetTrade: 'asset_trade',
    AssetSale: 'asset_sale',
    AssetPurchase: 'asset_purchase',
    AssetDividend: 'asset_dividend',
    AssetBalanceTransfer: 'asset_balance_transfer',
    AccountFees: 'account_fees',
    CashBalanceTransfer: 'cash_balance_transfer'
} as const;

export type TransactionTypeFilter = typeof TransactionTypeFilter[keyof typeof TransactionTypeFilter];


/**
 * 
 * @export
 * @enum {string}
 */

export const TransactionVisibility = {
    Default: 'default',
    Ghost: 'ghost',
    Hidden: 'hidden'
} as const;

export type TransactionVisibility = typeof TransactionVisibility[keyof typeof TransactionVisibility];


/**
 * @type TransactionWithEntryIds
 * @export
 */
export type TransactionWithEntryIds = { type: 'account_fees' } & AccountFeesTransactionWithEntryIds | { type: 'asset_balance_transfer' } & AssetBalanceTransferTransactionWithEntryIds | { type: 'asset_dividend' } & AssetDividendTransactionWithEntryIds | { type: 'asset_purchase' } & AssetPurchaseTransactionWithEntryIds | { type: 'asset_sale' } & AssetSaleTransactionWithEntryIds | { type: 'asset_trade' } & AssetTradeTransactionWithEntryIds | { type: 'asset_transfer_in' } & AssetTransferInTransactionWithEntryIds | { type: 'asset_transfer_out' } & AssetTransferOutTransactionWithEntryIds | { type: 'cash_balance_transfer' } & CashBalanceTransferTransactionWithEntryIds | { type: 'cash_dividend' } & CashDividendTransactionWithEntryIds | { type: 'cash_transfer_in' } & CashTransferInTransactionWithEntryIds | { type: 'cash_transfer_out' } & CashTransferOutTransactionWithEntryIds | { type: 'regular' } & RegularTransactionWithEntryIds;

/**
 * 
 * @export
 * @interface UpdateAccount
 */
export interface UpdateAccount {
    /**
     * 
     * @type {number}
     * @memberof UpdateAccount
     */
    'account_type': number;
    /**
     * Account name
     * @type {string}
     * @memberof UpdateAccount
     */
    'name': string;
    /**
     * 
     * @type {Array<AccountIdentifier>}
     * @memberof UpdateAccount
     */
    'identifiers'?: Array<AccountIdentifier>;
    /**
     * 
     * @type {number}
     * @memberof UpdateAccount
     */
    'liquidity_type': number;
    /**
     * Ownership share. Must be > 0 and <= 1.
     * @type {number}
     * @memberof UpdateAccount
     */
    'ownership_share': number;
}
/**
 * 
 * @export
 * @interface UpdateBindingRequest
 */
export interface UpdateBindingRequest {
    /**
     * 
     * @type {BindingUpdateStatus}
     * @memberof UpdateBindingRequest
     */
    'status': BindingUpdateStatus;
    /**
     * 
     * @type {BindingWriteMode}
     * @memberof UpdateBindingRequest
     */
    'write_mode': BindingWriteMode;
}


/**
 * 
 * @export
 * @interface UpdateProperty
 */
export interface UpdateProperty {
    /**
     * Account name
     * @type {string}
     * @memberof UpdateProperty
     */
    'name': string;
    /**
     * Ownership share. Must be > 0 and <= 1.
     * @type {number}
     * @memberof UpdateProperty
     */
    'ownership_share': number;
}
/**
 * 
 * @export
 * @interface UpdateTransactionGroupResponse
 */
export interface UpdateTransactionGroupResponse {
    /**
     * 
     * @type {Array<AccountAccountAccountTypeIdWithId>}
     * @memberof UpdateTransactionGroupResponse
     */
    'accounts': Array<AccountAccountAccountTypeIdWithId>;
    /**
     * 
     * @type {Array<AssetAssetRequiredAssetTypeIdWithId>}
     * @memberof UpdateTransactionGroupResponse
     */
    'assets': Array<AssetAssetRequiredAssetTypeIdWithId>;
    /**
     * 
     * @type {Array<CategoryRequiredCategoryTypeIdWithId>}
     * @memberof UpdateTransactionGroupResponse
     */
    'categories'?: Array<CategoryRequiredCategoryTypeIdWithId>;
    /**
     * 
     * @type {TransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntries}
     * @memberof UpdateTransactionGroupResponse
     */
    'group': TransactionGroupRequiredIdentifiableTransactionWithIdentifiableEntries;
}
/**
 * 
 * @export
 * @interface UpdateTransactionRequest
 */
export interface UpdateTransactionRequest {
    /**
     * 
     * @type {TransactionWithEntryIds}
     * @memberof UpdateTransactionRequest
     */
    'transaction': TransactionWithEntryIds;
}
/**
 * 
 * @export
 * @interface UpdateTransactionResponse
 */
export interface UpdateTransactionResponse {
    /**
     * 
     * @type {Array<AccountAccountAccountTypeIdWithId>}
     * @memberof UpdateTransactionResponse
     */
    'accounts': Array<AccountAccountAccountTypeIdWithId>;
    /**
     * 
     * @type {Array<AssetAssetRequiredAssetTypeIdWithId>}
     * @memberof UpdateTransactionResponse
     */
    'assets': Array<AssetAssetRequiredAssetTypeIdWithId>;
    /**
     * 
     * @type {Array<CategoryRequiredCategoryTypeIdWithId>}
     * @memberof UpdateTransactionResponse
     */
    'categories'?: Array<CategoryRequiredCategoryTypeIdWithId>;
    /**
     * 
     * @type {RequiredTransaction}
     * @memberof UpdateTransactionResponse
     */
    'transaction': RequiredTransaction;
}
/**
 * 
 * @export
 * @interface UploadMetadata
 */
export interface UploadMetadata {
    /**
     * 
     * @type {number}
     * @memberof UploadMetadata
     */
    'upload_expires_in_seconds': number;
    /**
     * 
     * @type {{ [key: string]: string; }}
     * @memberof UploadMetadata
     */
    'upload_headers': { [key: string]: string; };
    /**
     * 
     * @type {string}
     * @memberof UploadMetadata
     */
    'upload_method': string;
    /**
     * 
     * @type {string}
     * @memberof UploadMetadata
     */
    'upload_url': string;
}
/**
 * 
 * @export
 * @interface UserAssetPairMetadata
 */
export interface UserAssetPairMetadata {
    /**
     * Exchange name
     * @type {string}
     * @memberof UserAssetPairMetadata
     */
    'exchange': string;
}
/**
 * 
 * @export
 * @interface UserMetadata
 */
export interface UserMetadata {
    /**
     * 
     * @type {string}
     * @memberof UserMetadata
     */
    'image_url'?: string | null;
    /**
     * 
     * @type {string}
     * @memberof UserMetadata
     */
    'username': string;
}

/**
 * AIApi - axios parameter creator
 * @export
 */
export const AIApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUsage: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getUsage', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/ai/usage`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * AIApi - functional programming interface
 * @export
 */
export const AIApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = AIApiAxiosParamCreator(configuration)
    return {
        /**
         * 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getUsage(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AiUsageResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getUsage(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AIApi.getUsage']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * AIApi - factory interface
 * @export
 */
export const AIApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = AIApiFp(configuration)
    return {
        /**
         * 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUsage(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<AiUsageResponse> {
            return localVarFp.getUsage(userId, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * AIApi - interface
 * @export
 * @interface AIApi
 */
export interface AIApiInterface {
    /**
     * 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIApiInterface
     */
    getUsage(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<AiUsageResponse>;

}

/**
 * AIApi - object-oriented interface
 * @export
 * @class AIApi
 * @extends {BaseAPI}
 */
export class AIApi extends BaseAPI implements AIApiInterface {
    /**
     * 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIApi
     */
    public getUsage(userId: string, options?: RawAxiosRequestConfig) {
        return AIApiFp(this.configuration).getUsage(userId, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * AIConversationsApi - axios parameter creator
 * @export
 */
export const AIConversationsApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createConversation: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('createConversation', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/ai/conversations`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} conversationId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteConversation: async (userId: string, conversationId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('deleteConversation', 'userId', userId)
            // verify required parameter 'conversationId' is not null or undefined
            assertParamExists('deleteConversation', 'conversationId', conversationId)
            const localVarPath = `/api/users/{user_id}/ai/conversations/{conversation_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"conversation_id"}}`, encodeURIComponent(String(conversationId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} conversationId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getConversation: async (userId: string, conversationId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getConversation', 'userId', userId)
            // verify required parameter 'conversationId' is not null or undefined
            assertParamExists('getConversation', 'conversationId', conversationId)
            const localVarPath = `/api/users/{user_id}/ai/conversations/{conversation_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"conversation_id"}}`, encodeURIComponent(String(conversationId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} conversationId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getMessages: async (userId: string, conversationId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getMessages', 'userId', userId)
            // verify required parameter 'conversationId' is not null or undefined
            assertParamExists('getMessages', 'conversationId', conversationId)
            const localVarPath = `/api/users/{user_id}/ai/conversations/{conversation_id}/messages`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"conversation_id"}}`, encodeURIComponent(String(conversationId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listConversations: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('listConversations', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/ai/conversations`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * AIConversationsApi - functional programming interface
 * @export
 */
export const AIConversationsApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = AIConversationsApiAxiosParamCreator(configuration)
    return {
        /**
         * 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async createConversation(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<IdentifiableConversationResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.createConversation(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AIConversationsApi.createConversation']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} conversationId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async deleteConversation(userId: string, conversationId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.deleteConversation(userId, conversationId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AIConversationsApi.deleteConversation']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} conversationId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getConversation(userId: string, conversationId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<ConversationResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getConversation(userId, conversationId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AIConversationsApi.getConversation']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} conversationId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getMessages(userId: string, conversationId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<Array<IdentifiableMessageResponse>>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getMessages(userId, conversationId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AIConversationsApi.getMessages']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async listConversations(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<Array<IdentifiableConversationResponse>>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.listConversations(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AIConversationsApi.listConversations']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * AIConversationsApi - factory interface
 * @export
 */
export const AIConversationsApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = AIConversationsApiFp(configuration)
    return {
        /**
         * 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createConversation(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<IdentifiableConversationResponse> {
            return localVarFp.createConversation(userId, options).then((request) => request(axios, basePath));
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} conversationId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteConversation(userId: string, conversationId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.deleteConversation(userId, conversationId, options).then((request) => request(axios, basePath));
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} conversationId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getConversation(userId: string, conversationId: string, options?: RawAxiosRequestConfig): AxiosPromise<ConversationResponse> {
            return localVarFp.getConversation(userId, conversationId, options).then((request) => request(axios, basePath));
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} conversationId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getMessages(userId: string, conversationId: string, options?: RawAxiosRequestConfig): AxiosPromise<Array<IdentifiableMessageResponse>> {
            return localVarFp.getMessages(userId, conversationId, options).then((request) => request(axios, basePath));
        },
        /**
         * 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listConversations(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<Array<IdentifiableConversationResponse>> {
            return localVarFp.listConversations(userId, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * AIConversationsApi - interface
 * @export
 * @interface AIConversationsApi
 */
export interface AIConversationsApiInterface {
    /**
     * 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIConversationsApiInterface
     */
    createConversation(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<IdentifiableConversationResponse>;

    /**
     * 
     * @param {string} userId 
     * @param {string} conversationId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIConversationsApiInterface
     */
    deleteConversation(userId: string, conversationId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * 
     * @param {string} userId 
     * @param {string} conversationId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIConversationsApiInterface
     */
    getConversation(userId: string, conversationId: string, options?: RawAxiosRequestConfig): AxiosPromise<ConversationResponse>;

    /**
     * 
     * @param {string} userId 
     * @param {string} conversationId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIConversationsApiInterface
     */
    getMessages(userId: string, conversationId: string, options?: RawAxiosRequestConfig): AxiosPromise<Array<IdentifiableMessageResponse>>;

    /**
     * 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIConversationsApiInterface
     */
    listConversations(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<Array<IdentifiableConversationResponse>>;

}

/**
 * AIConversationsApi - object-oriented interface
 * @export
 * @class AIConversationsApi
 * @extends {BaseAPI}
 */
export class AIConversationsApi extends BaseAPI implements AIConversationsApiInterface {
    /**
     * 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIConversationsApi
     */
    public createConversation(userId: string, options?: RawAxiosRequestConfig) {
        return AIConversationsApiFp(this.configuration).createConversation(userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * 
     * @param {string} userId 
     * @param {string} conversationId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIConversationsApi
     */
    public deleteConversation(userId: string, conversationId: string, options?: RawAxiosRequestConfig) {
        return AIConversationsApiFp(this.configuration).deleteConversation(userId, conversationId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * 
     * @param {string} userId 
     * @param {string} conversationId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIConversationsApi
     */
    public getConversation(userId: string, conversationId: string, options?: RawAxiosRequestConfig) {
        return AIConversationsApiFp(this.configuration).getConversation(userId, conversationId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * 
     * @param {string} userId 
     * @param {string} conversationId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIConversationsApi
     */
    public getMessages(userId: string, conversationId: string, options?: RawAxiosRequestConfig) {
        return AIConversationsApiFp(this.configuration).getMessages(userId, conversationId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIConversationsApi
     */
    public listConversations(userId: string, options?: RawAxiosRequestConfig) {
        return AIConversationsApiFp(this.configuration).listConversations(userId, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * AIQuickUploadApi - axios parameter creator
 * @export
 */
export const AIQuickUploadApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * 
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {CompleteQuickUploadRequest} completeQuickUploadRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        complete: async (userId: string, quickUploadId: string, completeQuickUploadRequest: CompleteQuickUploadRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('complete', 'userId', userId)
            // verify required parameter 'quickUploadId' is not null or undefined
            assertParamExists('complete', 'quickUploadId', quickUploadId)
            // verify required parameter 'completeQuickUploadRequest' is not null or undefined
            assertParamExists('complete', 'completeQuickUploadRequest', completeQuickUploadRequest)
            const localVarPath = `/api/users/{user_id}/ai/quick-upload/{quick_upload_id}/complete`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"quick_upload_id"}}`, encodeURIComponent(String(quickUploadId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(completeQuickUploadRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * 
         * @param {string} userId 
         * @param {CreateQuickUploadRequest} createQuickUploadRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createQuickUpload: async (userId: string, createQuickUploadRequest: CreateQuickUploadRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('createQuickUpload', 'userId', userId)
            // verify required parameter 'createQuickUploadRequest' is not null or undefined
            assertParamExists('createQuickUpload', 'createQuickUploadRequest', createQuickUploadRequest)
            const localVarPath = `/api/users/{user_id}/ai/quick-upload`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(createQuickUploadRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getQuickUpload: async (userId: string, quickUploadId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getQuickUpload', 'userId', userId)
            // verify required parameter 'quickUploadId' is not null or undefined
            assertParamExists('getQuickUpload', 'quickUploadId', quickUploadId)
            const localVarPath = `/api/users/{user_id}/ai/quick-upload/{quick_upload_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"quick_upload_id"}}`, encodeURIComponent(String(quickUploadId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Lists the ledger transactions this receipt may already be, best match first: individual transactions whose amount equals the receipt\'s total exactly. Merging into one of them splits it into the receipt\'s lines instead of adding a new transaction.
         * @summary List Quick Upload Matches
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listQuickUploadMatches: async (userId: string, quickUploadId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('listQuickUploadMatches', 'userId', userId)
            // verify required parameter 'quickUploadId' is not null or undefined
            assertParamExists('listQuickUploadMatches', 'quickUploadId', quickUploadId)
            const localVarPath = `/api/users/{user_id}/ai/quick-upload/{quick_upload_id}/matches`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"quick_upload_id"}}`, encodeURIComponent(String(quickUploadId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listQuickUploads: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('listQuickUploads', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/ai/quick-upload`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Accepts the receipt into an existing ledger transaction instead of adding a new one. The transaction keeps its account, currency and where it came from; it takes the receipt\'s date and becomes a group of the receipt\'s lines, which must add up exactly to its amount.
         * @summary Merge Quick Upload Into A Transaction
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {MergeQuickUploadRequest} mergeQuickUploadRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        mergeQuickUpload: async (userId: string, quickUploadId: string, mergeQuickUploadRequest: MergeQuickUploadRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('mergeQuickUpload', 'userId', userId)
            // verify required parameter 'quickUploadId' is not null or undefined
            assertParamExists('mergeQuickUpload', 'quickUploadId', quickUploadId)
            // verify required parameter 'mergeQuickUploadRequest' is not null or undefined
            assertParamExists('mergeQuickUpload', 'mergeQuickUploadRequest', mergeQuickUploadRequest)
            const localVarPath = `/api/users/{user_id}/ai/quick-upload/{quick_upload_id}/merge`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"quick_upload_id"}}`, encodeURIComponent(String(quickUploadId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(mergeQuickUploadRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        retryQuickUpload: async (userId: string, quickUploadId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('retryQuickUpload', 'userId', userId)
            // verify required parameter 'quickUploadId' is not null or undefined
            assertParamExists('retryQuickUpload', 'quickUploadId', quickUploadId)
            const localVarPath = `/api/users/{user_id}/ai/quick-upload/{quick_upload_id}/retry`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"quick_upload_id"}}`, encodeURIComponent(String(quickUploadId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {QuickUploadMessageRequest} quickUploadMessageRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        sendCorrection: async (userId: string, quickUploadId: string, quickUploadMessageRequest: QuickUploadMessageRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('sendCorrection', 'userId', userId)
            // verify required parameter 'quickUploadId' is not null or undefined
            assertParamExists('sendCorrection', 'quickUploadId', quickUploadId)
            // verify required parameter 'quickUploadMessageRequest' is not null or undefined
            assertParamExists('sendCorrection', 'quickUploadMessageRequest', quickUploadMessageRequest)
            const localVarPath = `/api/users/{user_id}/ai/quick-upload/{quick_upload_id}/message`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"quick_upload_id"}}`, encodeURIComponent(String(quickUploadId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(quickUploadMessageRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * AIQuickUploadApi - functional programming interface
 * @export
 */
export const AIQuickUploadApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = AIQuickUploadApiAxiosParamCreator(configuration)
    return {
        /**
         * 
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {CompleteQuickUploadRequest} completeQuickUploadRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async complete(userId: string, quickUploadId: string, completeQuickUploadRequest: CompleteQuickUploadRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.complete(userId, quickUploadId, completeQuickUploadRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AIQuickUploadApi.complete']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * 
         * @param {string} userId 
         * @param {CreateQuickUploadRequest} createQuickUploadRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async createQuickUpload(userId: string, createQuickUploadRequest: CreateQuickUploadRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<IdentifiableQuickUploadResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.createQuickUpload(userId, createQuickUploadRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AIQuickUploadApi.createQuickUpload']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getQuickUpload(userId: string, quickUploadId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<QuickUploadResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getQuickUpload(userId, quickUploadId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AIQuickUploadApi.getQuickUpload']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Lists the ledger transactions this receipt may already be, best match first: individual transactions whose amount equals the receipt\'s total exactly. Merging into one of them splits it into the receipt\'s lines instead of adding a new transaction.
         * @summary List Quick Upload Matches
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async listQuickUploadMatches(userId: string, quickUploadId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetQuickUploadMatchesResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.listQuickUploadMatches(userId, quickUploadId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AIQuickUploadApi.listQuickUploadMatches']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async listQuickUploads(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<Array<IdentifiableQuickUploadResponse>>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.listQuickUploads(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AIQuickUploadApi.listQuickUploads']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Accepts the receipt into an existing ledger transaction instead of adding a new one. The transaction keeps its account, currency and where it came from; it takes the receipt\'s date and becomes a group of the receipt\'s lines, which must add up exactly to its amount.
         * @summary Merge Quick Upload Into A Transaction
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {MergeQuickUploadRequest} mergeQuickUploadRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async mergeQuickUpload(userId: string, quickUploadId: string, mergeQuickUploadRequest: MergeQuickUploadRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.mergeQuickUpload(userId, quickUploadId, mergeQuickUploadRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AIQuickUploadApi.mergeQuickUpload']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async retryQuickUpload(userId: string, quickUploadId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.retryQuickUpload(userId, quickUploadId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AIQuickUploadApi.retryQuickUpload']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {QuickUploadMessageRequest} quickUploadMessageRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async sendCorrection(userId: string, quickUploadId: string, quickUploadMessageRequest: QuickUploadMessageRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<QuickUploadMessageResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.sendCorrection(userId, quickUploadId, quickUploadMessageRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AIQuickUploadApi.sendCorrection']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * AIQuickUploadApi - factory interface
 * @export
 */
export const AIQuickUploadApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = AIQuickUploadApiFp(configuration)
    return {
        /**
         * 
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {CompleteQuickUploadRequest} completeQuickUploadRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        complete(userId: string, quickUploadId: string, completeQuickUploadRequest: CompleteQuickUploadRequest, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.complete(userId, quickUploadId, completeQuickUploadRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * 
         * @param {string} userId 
         * @param {CreateQuickUploadRequest} createQuickUploadRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createQuickUpload(userId: string, createQuickUploadRequest: CreateQuickUploadRequest, options?: RawAxiosRequestConfig): AxiosPromise<IdentifiableQuickUploadResponse> {
            return localVarFp.createQuickUpload(userId, createQuickUploadRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getQuickUpload(userId: string, quickUploadId: string, options?: RawAxiosRequestConfig): AxiosPromise<QuickUploadResponse> {
            return localVarFp.getQuickUpload(userId, quickUploadId, options).then((request) => request(axios, basePath));
        },
        /**
         * Lists the ledger transactions this receipt may already be, best match first: individual transactions whose amount equals the receipt\'s total exactly. Merging into one of them splits it into the receipt\'s lines instead of adding a new transaction.
         * @summary List Quick Upload Matches
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listQuickUploadMatches(userId: string, quickUploadId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetQuickUploadMatchesResponse> {
            return localVarFp.listQuickUploadMatches(userId, quickUploadId, options).then((request) => request(axios, basePath));
        },
        /**
         * 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listQuickUploads(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<Array<IdentifiableQuickUploadResponse>> {
            return localVarFp.listQuickUploads(userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Accepts the receipt into an existing ledger transaction instead of adding a new one. The transaction keeps its account, currency and where it came from; it takes the receipt\'s date and becomes a group of the receipt\'s lines, which must add up exactly to its amount.
         * @summary Merge Quick Upload Into A Transaction
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {MergeQuickUploadRequest} mergeQuickUploadRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        mergeQuickUpload(userId: string, quickUploadId: string, mergeQuickUploadRequest: MergeQuickUploadRequest, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.mergeQuickUpload(userId, quickUploadId, mergeQuickUploadRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        retryQuickUpload(userId: string, quickUploadId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.retryQuickUpload(userId, quickUploadId, options).then((request) => request(axios, basePath));
        },
        /**
         * 
         * @param {string} userId 
         * @param {string} quickUploadId 
         * @param {QuickUploadMessageRequest} quickUploadMessageRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        sendCorrection(userId: string, quickUploadId: string, quickUploadMessageRequest: QuickUploadMessageRequest, options?: RawAxiosRequestConfig): AxiosPromise<QuickUploadMessageResponse> {
            return localVarFp.sendCorrection(userId, quickUploadId, quickUploadMessageRequest, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * AIQuickUploadApi - interface
 * @export
 * @interface AIQuickUploadApi
 */
export interface AIQuickUploadApiInterface {
    /**
     * 
     * @param {string} userId 
     * @param {string} quickUploadId 
     * @param {CompleteQuickUploadRequest} completeQuickUploadRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApiInterface
     */
    complete(userId: string, quickUploadId: string, completeQuickUploadRequest: CompleteQuickUploadRequest, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * 
     * @param {string} userId 
     * @param {CreateQuickUploadRequest} createQuickUploadRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApiInterface
     */
    createQuickUpload(userId: string, createQuickUploadRequest: CreateQuickUploadRequest, options?: RawAxiosRequestConfig): AxiosPromise<IdentifiableQuickUploadResponse>;

    /**
     * 
     * @param {string} userId 
     * @param {string} quickUploadId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApiInterface
     */
    getQuickUpload(userId: string, quickUploadId: string, options?: RawAxiosRequestConfig): AxiosPromise<QuickUploadResponse>;

    /**
     * Lists the ledger transactions this receipt may already be, best match first: individual transactions whose amount equals the receipt\'s total exactly. Merging into one of them splits it into the receipt\'s lines instead of adding a new transaction.
     * @summary List Quick Upload Matches
     * @param {string} userId 
     * @param {string} quickUploadId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApiInterface
     */
    listQuickUploadMatches(userId: string, quickUploadId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetQuickUploadMatchesResponse>;

    /**
     * 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApiInterface
     */
    listQuickUploads(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<Array<IdentifiableQuickUploadResponse>>;

    /**
     * Accepts the receipt into an existing ledger transaction instead of adding a new one. The transaction keeps its account, currency and where it came from; it takes the receipt\'s date and becomes a group of the receipt\'s lines, which must add up exactly to its amount.
     * @summary Merge Quick Upload Into A Transaction
     * @param {string} userId 
     * @param {string} quickUploadId 
     * @param {MergeQuickUploadRequest} mergeQuickUploadRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApiInterface
     */
    mergeQuickUpload(userId: string, quickUploadId: string, mergeQuickUploadRequest: MergeQuickUploadRequest, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * 
     * @param {string} userId 
     * @param {string} quickUploadId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApiInterface
     */
    retryQuickUpload(userId: string, quickUploadId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * 
     * @param {string} userId 
     * @param {string} quickUploadId 
     * @param {QuickUploadMessageRequest} quickUploadMessageRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApiInterface
     */
    sendCorrection(userId: string, quickUploadId: string, quickUploadMessageRequest: QuickUploadMessageRequest, options?: RawAxiosRequestConfig): AxiosPromise<QuickUploadMessageResponse>;

}

/**
 * AIQuickUploadApi - object-oriented interface
 * @export
 * @class AIQuickUploadApi
 * @extends {BaseAPI}
 */
export class AIQuickUploadApi extends BaseAPI implements AIQuickUploadApiInterface {
    /**
     * 
     * @param {string} userId 
     * @param {string} quickUploadId 
     * @param {CompleteQuickUploadRequest} completeQuickUploadRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApi
     */
    public complete(userId: string, quickUploadId: string, completeQuickUploadRequest: CompleteQuickUploadRequest, options?: RawAxiosRequestConfig) {
        return AIQuickUploadApiFp(this.configuration).complete(userId, quickUploadId, completeQuickUploadRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * 
     * @param {string} userId 
     * @param {CreateQuickUploadRequest} createQuickUploadRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApi
     */
    public createQuickUpload(userId: string, createQuickUploadRequest: CreateQuickUploadRequest, options?: RawAxiosRequestConfig) {
        return AIQuickUploadApiFp(this.configuration).createQuickUpload(userId, createQuickUploadRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * 
     * @param {string} userId 
     * @param {string} quickUploadId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApi
     */
    public getQuickUpload(userId: string, quickUploadId: string, options?: RawAxiosRequestConfig) {
        return AIQuickUploadApiFp(this.configuration).getQuickUpload(userId, quickUploadId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Lists the ledger transactions this receipt may already be, best match first: individual transactions whose amount equals the receipt\'s total exactly. Merging into one of them splits it into the receipt\'s lines instead of adding a new transaction.
     * @summary List Quick Upload Matches
     * @param {string} userId 
     * @param {string} quickUploadId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApi
     */
    public listQuickUploadMatches(userId: string, quickUploadId: string, options?: RawAxiosRequestConfig) {
        return AIQuickUploadApiFp(this.configuration).listQuickUploadMatches(userId, quickUploadId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApi
     */
    public listQuickUploads(userId: string, options?: RawAxiosRequestConfig) {
        return AIQuickUploadApiFp(this.configuration).listQuickUploads(userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Accepts the receipt into an existing ledger transaction instead of adding a new one. The transaction keeps its account, currency and where it came from; it takes the receipt\'s date and becomes a group of the receipt\'s lines, which must add up exactly to its amount.
     * @summary Merge Quick Upload Into A Transaction
     * @param {string} userId 
     * @param {string} quickUploadId 
     * @param {MergeQuickUploadRequest} mergeQuickUploadRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApi
     */
    public mergeQuickUpload(userId: string, quickUploadId: string, mergeQuickUploadRequest: MergeQuickUploadRequest, options?: RawAxiosRequestConfig) {
        return AIQuickUploadApiFp(this.configuration).mergeQuickUpload(userId, quickUploadId, mergeQuickUploadRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * 
     * @param {string} userId 
     * @param {string} quickUploadId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApi
     */
    public retryQuickUpload(userId: string, quickUploadId: string, options?: RawAxiosRequestConfig) {
        return AIQuickUploadApiFp(this.configuration).retryQuickUpload(userId, quickUploadId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * 
     * @param {string} userId 
     * @param {string} quickUploadId 
     * @param {QuickUploadMessageRequest} quickUploadMessageRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AIQuickUploadApi
     */
    public sendCorrection(userId: string, quickUploadId: string, quickUploadMessageRequest: QuickUploadMessageRequest, options?: RawAxiosRequestConfig) {
        return AIQuickUploadApiFp(this.configuration).sendCorrection(userId, quickUploadId, quickUploadMessageRequest, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * AccountPortfolioApi - axios parameter creator
 * @export
 */
export const AccountPortfolioApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Returns the value of one asset held in a specific account at specific points in time, depending on the range provided.
         * @summary Get Account Asset History
         * @param {string} userId 
         * @param {string} accountId 
         * @param {number} assetId 
         * @param {string} [range] 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccountAssetHistory: async (userId: string, accountId: string, assetId: number, range?: string, defaultAssetId?: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getAccountAssetHistory', 'userId', userId)
            // verify required parameter 'accountId' is not null or undefined
            assertParamExists('getAccountAssetHistory', 'accountId', accountId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('getAccountAssetHistory', 'assetId', assetId)
            const localVarPath = `/api/users/{user_id}/accounts/{account_id}/portfolio/assets/{asset_id}/history`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"account_id"}}`, encodeURIComponent(String(accountId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (range !== undefined) {
                localVarQueryParameter['range'] = range;
            }

            if (defaultAssetId !== undefined) {
                localVarQueryParameter['default_asset_id'] = defaultAssetId;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Returns net worth history scoped to a specific account.
         * @summary Get Account Net Worth History
         * @param {string} userId 
         * @param {string} accountId 
         * @param {string} [range] 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccountNetworthHistory: async (userId: string, accountId: string, range?: string, defaultAssetId?: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getAccountNetworthHistory', 'userId', userId)
            // verify required parameter 'accountId' is not null or undefined
            assertParamExists('getAccountNetworthHistory', 'accountId', accountId)
            const localVarPath = `/api/users/{user_id}/accounts/{account_id}/portfolio/history`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"account_id"}}`, encodeURIComponent(String(accountId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (range !== undefined) {
                localVarQueryParameter['range'] = range;
            }

            if (defaultAssetId !== undefined) {
                localVarQueryParameter['default_asset_id'] = defaultAssetId;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Returns portfolio overview scoped to a specific account.
         * @summary Get Account Portfolio Overview
         * @param {string} userId 
         * @param {string} accountId 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccountPortfolioOverview: async (userId: string, accountId: string, defaultAssetId?: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getAccountPortfolioOverview', 'userId', userId)
            // verify required parameter 'accountId' is not null or undefined
            assertParamExists('getAccountPortfolioOverview', 'accountId', accountId)
            const localVarPath = `/api/users/{user_id}/accounts/{account_id}/portfolio/overview`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"account_id"}}`, encodeURIComponent(String(accountId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (defaultAssetId !== undefined) {
                localVarQueryParameter['default_asset_id'] = defaultAssetId;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Returns paginated transactions scoped to a specific account.
         * @summary Get Account Transactions
         * @param {string} userId 
         * @param {string} accountId 
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {string} [query] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccountTransactions: async (userId: string, accountId: string, count?: number, start?: number, query?: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getAccountTransactions', 'userId', userId)
            // verify required parameter 'accountId' is not null or undefined
            assertParamExists('getAccountTransactions', 'accountId', accountId)
            const localVarPath = `/api/users/{user_id}/accounts/{account_id}/transactions`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"account_id"}}`, encodeURIComponent(String(accountId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (count !== undefined) {
                localVarQueryParameter['count'] = count;
            }

            if (start !== undefined) {
                localVarQueryParameter['start'] = start;
            }

            if (query !== undefined) {
                localVarQueryParameter['query'] = query;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * AccountPortfolioApi - functional programming interface
 * @export
 */
export const AccountPortfolioApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = AccountPortfolioApiAxiosParamCreator(configuration)
    return {
        /**
         * Returns the value of one asset held in a specific account at specific points in time, depending on the range provided.
         * @summary Get Account Asset History
         * @param {string} userId 
         * @param {string} accountId 
         * @param {number} assetId 
         * @param {string} [range] 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAccountAssetHistory(userId: string, accountId: string, assetId: number, range?: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetNetWorthHistoryResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAccountAssetHistory(userId, accountId, assetId, range, defaultAssetId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AccountPortfolioApi.getAccountAssetHistory']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Returns net worth history scoped to a specific account.
         * @summary Get Account Net Worth History
         * @param {string} userId 
         * @param {string} accountId 
         * @param {string} [range] 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAccountNetworthHistory(userId: string, accountId: string, range?: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetNetWorthHistoryResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAccountNetworthHistory(userId, accountId, range, defaultAssetId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AccountPortfolioApi.getAccountNetworthHistory']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Returns portfolio overview scoped to a specific account.
         * @summary Get Account Portfolio Overview
         * @param {string} userId 
         * @param {string} accountId 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAccountPortfolioOverview(userId: string, accountId: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetPortfolioOverview>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAccountPortfolioOverview(userId, accountId, defaultAssetId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AccountPortfolioApi.getAccountPortfolioOverview']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Returns paginated transactions scoped to a specific account.
         * @summary Get Account Transactions
         * @param {string} userId 
         * @param {string} accountId 
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {string} [query] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAccountTransactions(userId: string, accountId: string, count?: number, start?: number, query?: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AccountTransactionsPage>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAccountTransactions(userId, accountId, count, start, query, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AccountPortfolioApi.getAccountTransactions']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * AccountPortfolioApi - factory interface
 * @export
 */
export const AccountPortfolioApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = AccountPortfolioApiFp(configuration)
    return {
        /**
         * Returns the value of one asset held in a specific account at specific points in time, depending on the range provided.
         * @summary Get Account Asset History
         * @param {string} userId 
         * @param {string} accountId 
         * @param {number} assetId 
         * @param {string} [range] 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccountAssetHistory(userId: string, accountId: string, assetId: number, range?: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): AxiosPromise<GetNetWorthHistoryResponse> {
            return localVarFp.getAccountAssetHistory(userId, accountId, assetId, range, defaultAssetId, options).then((request) => request(axios, basePath));
        },
        /**
         * Returns net worth history scoped to a specific account.
         * @summary Get Account Net Worth History
         * @param {string} userId 
         * @param {string} accountId 
         * @param {string} [range] 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccountNetworthHistory(userId: string, accountId: string, range?: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): AxiosPromise<GetNetWorthHistoryResponse> {
            return localVarFp.getAccountNetworthHistory(userId, accountId, range, defaultAssetId, options).then((request) => request(axios, basePath));
        },
        /**
         * Returns portfolio overview scoped to a specific account.
         * @summary Get Account Portfolio Overview
         * @param {string} userId 
         * @param {string} accountId 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccountPortfolioOverview(userId: string, accountId: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): AxiosPromise<GetPortfolioOverview> {
            return localVarFp.getAccountPortfolioOverview(userId, accountId, defaultAssetId, options).then((request) => request(axios, basePath));
        },
        /**
         * Returns paginated transactions scoped to a specific account.
         * @summary Get Account Transactions
         * @param {string} userId 
         * @param {string} accountId 
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {string} [query] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccountTransactions(userId: string, accountId: string, count?: number, start?: number, query?: string, options?: RawAxiosRequestConfig): AxiosPromise<AccountTransactionsPage> {
            return localVarFp.getAccountTransactions(userId, accountId, count, start, query, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * AccountPortfolioApi - interface
 * @export
 * @interface AccountPortfolioApi
 */
export interface AccountPortfolioApiInterface {
    /**
     * Returns the value of one asset held in a specific account at specific points in time, depending on the range provided.
     * @summary Get Account Asset History
     * @param {string} userId 
     * @param {string} accountId 
     * @param {number} assetId 
     * @param {string} [range] 
     * @param {number} [defaultAssetId] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountPortfolioApiInterface
     */
    getAccountAssetHistory(userId: string, accountId: string, assetId: number, range?: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): AxiosPromise<GetNetWorthHistoryResponse>;

    /**
     * Returns net worth history scoped to a specific account.
     * @summary Get Account Net Worth History
     * @param {string} userId 
     * @param {string} accountId 
     * @param {string} [range] 
     * @param {number} [defaultAssetId] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountPortfolioApiInterface
     */
    getAccountNetworthHistory(userId: string, accountId: string, range?: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): AxiosPromise<GetNetWorthHistoryResponse>;

    /**
     * Returns portfolio overview scoped to a specific account.
     * @summary Get Account Portfolio Overview
     * @param {string} userId 
     * @param {string} accountId 
     * @param {number} [defaultAssetId] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountPortfolioApiInterface
     */
    getAccountPortfolioOverview(userId: string, accountId: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): AxiosPromise<GetPortfolioOverview>;

    /**
     * Returns paginated transactions scoped to a specific account.
     * @summary Get Account Transactions
     * @param {string} userId 
     * @param {string} accountId 
     * @param {number} [count] 
     * @param {number} [start] 
     * @param {string} [query] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountPortfolioApiInterface
     */
    getAccountTransactions(userId: string, accountId: string, count?: number, start?: number, query?: string, options?: RawAxiosRequestConfig): AxiosPromise<AccountTransactionsPage>;

}

/**
 * AccountPortfolioApi - object-oriented interface
 * @export
 * @class AccountPortfolioApi
 * @extends {BaseAPI}
 */
export class AccountPortfolioApi extends BaseAPI implements AccountPortfolioApiInterface {
    /**
     * Returns the value of one asset held in a specific account at specific points in time, depending on the range provided.
     * @summary Get Account Asset History
     * @param {string} userId 
     * @param {string} accountId 
     * @param {number} assetId 
     * @param {string} [range] 
     * @param {number} [defaultAssetId] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountPortfolioApi
     */
    public getAccountAssetHistory(userId: string, accountId: string, assetId: number, range?: string, defaultAssetId?: number, options?: RawAxiosRequestConfig) {
        return AccountPortfolioApiFp(this.configuration).getAccountAssetHistory(userId, accountId, assetId, range, defaultAssetId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Returns net worth history scoped to a specific account.
     * @summary Get Account Net Worth History
     * @param {string} userId 
     * @param {string} accountId 
     * @param {string} [range] 
     * @param {number} [defaultAssetId] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountPortfolioApi
     */
    public getAccountNetworthHistory(userId: string, accountId: string, range?: string, defaultAssetId?: number, options?: RawAxiosRequestConfig) {
        return AccountPortfolioApiFp(this.configuration).getAccountNetworthHistory(userId, accountId, range, defaultAssetId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Returns portfolio overview scoped to a specific account.
     * @summary Get Account Portfolio Overview
     * @param {string} userId 
     * @param {string} accountId 
     * @param {number} [defaultAssetId] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountPortfolioApi
     */
    public getAccountPortfolioOverview(userId: string, accountId: string, defaultAssetId?: number, options?: RawAxiosRequestConfig) {
        return AccountPortfolioApiFp(this.configuration).getAccountPortfolioOverview(userId, accountId, defaultAssetId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Returns paginated transactions scoped to a specific account.
     * @summary Get Account Transactions
     * @param {string} userId 
     * @param {string} accountId 
     * @param {number} [count] 
     * @param {number} [start] 
     * @param {string} [query] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountPortfolioApi
     */
    public getAccountTransactions(userId: string, accountId: string, count?: number, start?: number, query?: string, options?: RawAxiosRequestConfig) {
        return AccountPortfolioApiFp(this.configuration).getAccountTransactions(userId, accountId, count, start, query, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * AccountsApi - axios parameter creator
 * @export
 */
export const AccountsApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Adds a new account to the user.
         * @summary Add Account
         * @param {string} userId 
         * @param {UpdateAccount} updateAccount 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        addAccount: async (userId: string, updateAccount: UpdateAccount, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('addAccount', 'userId', userId)
            // verify required parameter 'updateAccount' is not null or undefined
            assertParamExists('addAccount', 'updateAccount', updateAccount)
            const localVarPath = `/api/users/{user_id}/accounts`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(updateAccount, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Marks account as inactive so that its unavailable anymore.
         * @summary Delete Account
         * @param {string} accountId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteAccount: async (accountId: string, userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'accountId' is not null or undefined
            assertParamExists('deleteAccount', 'accountId', accountId)
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('deleteAccount', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/accounts/{account_id}`
                .replace(`{${"account_id"}}`, encodeURIComponent(String(accountId)))
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Gets a specific account of the user with metadata.
         * @summary Get Account
         * @param {string} accountId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccount: async (accountId: string, userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'accountId' is not null or undefined
            assertParamExists('getAccount', 'accountId', accountId)
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getAccount', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/accounts/{account_id}`
                .replace(`{${"account_id"}}`, encodeURIComponent(String(accountId)))
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Retrieves all available account liquidity types
         * @summary Get Account Liquidity Types
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccountLiquidityTypes: async (options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            const localVarPath = `/api/accounts/liquidity-types`;
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Retrieves all available account types
         * @summary Get Account Types
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccountTypes: async (options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            const localVarPath = `/api/accounts/types`;
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Gets all accounts and its metadata associated with user
         * @summary Get Accounts
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccounts: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getAccounts', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/accounts`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Updates a specific account of the user with metadata.
         * @summary Update Account
         * @param {string} accountId 
         * @param {string} userId 
         * @param {UpdateAccount} updateAccount 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        updateAccount: async (accountId: string, userId: string, updateAccount: UpdateAccount, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'accountId' is not null or undefined
            assertParamExists('updateAccount', 'accountId', accountId)
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('updateAccount', 'userId', userId)
            // verify required parameter 'updateAccount' is not null or undefined
            assertParamExists('updateAccount', 'updateAccount', updateAccount)
            const localVarPath = `/api/users/{user_id}/accounts/{account_id}`
                .replace(`{${"account_id"}}`, encodeURIComponent(String(accountId)))
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(updateAccount, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * AccountsApi - functional programming interface
 * @export
 */
export const AccountsApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = AccountsApiAxiosParamCreator(configuration)
    return {
        /**
         * Adds a new account to the user.
         * @summary Add Account
         * @param {string} userId 
         * @param {UpdateAccount} updateAccount 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async addAccount(userId: string, updateAccount: UpdateAccount, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AddAccountResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.addAccount(userId, updateAccount, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AccountsApi.addAccount']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Marks account as inactive so that its unavailable anymore.
         * @summary Delete Account
         * @param {string} accountId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async deleteAccount(accountId: string, userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.deleteAccount(accountId, userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AccountsApi.deleteAccount']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Gets a specific account of the user with metadata.
         * @summary Get Account
         * @param {string} accountId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAccount(accountId: string, userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetAccountResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAccount(accountId, userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AccountsApi.getAccount']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Retrieves all available account liquidity types
         * @summary Get Account Liquidity Types
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAccountLiquidityTypes(options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetAccountLiquidityTypesResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAccountLiquidityTypes(options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AccountsApi.getAccountLiquidityTypes']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Retrieves all available account types
         * @summary Get Account Types
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAccountTypes(options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetAccountTypesResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAccountTypes(options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AccountsApi.getAccountTypes']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Gets all accounts and its metadata associated with user
         * @summary Get Accounts
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAccounts(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetAccountsResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAccounts(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AccountsApi.getAccounts']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Updates a specific account of the user with metadata.
         * @summary Update Account
         * @param {string} accountId 
         * @param {string} userId 
         * @param {UpdateAccount} updateAccount 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async updateAccount(accountId: string, userId: string, updateAccount: UpdateAccount, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<UpdateAccount>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.updateAccount(accountId, userId, updateAccount, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AccountsApi.updateAccount']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * AccountsApi - factory interface
 * @export
 */
export const AccountsApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = AccountsApiFp(configuration)
    return {
        /**
         * Adds a new account to the user.
         * @summary Add Account
         * @param {string} userId 
         * @param {UpdateAccount} updateAccount 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        addAccount(userId: string, updateAccount: UpdateAccount, options?: RawAxiosRequestConfig): AxiosPromise<AddAccountResponse> {
            return localVarFp.addAccount(userId, updateAccount, options).then((request) => request(axios, basePath));
        },
        /**
         * Marks account as inactive so that its unavailable anymore.
         * @summary Delete Account
         * @param {string} accountId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteAccount(accountId: string, userId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.deleteAccount(accountId, userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Gets a specific account of the user with metadata.
         * @summary Get Account
         * @param {string} accountId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccount(accountId: string, userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetAccountResponse> {
            return localVarFp.getAccount(accountId, userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Retrieves all available account liquidity types
         * @summary Get Account Liquidity Types
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccountLiquidityTypes(options?: RawAxiosRequestConfig): AxiosPromise<GetAccountLiquidityTypesResponse> {
            return localVarFp.getAccountLiquidityTypes(options).then((request) => request(axios, basePath));
        },
        /**
         * Retrieves all available account types
         * @summary Get Account Types
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccountTypes(options?: RawAxiosRequestConfig): AxiosPromise<GetAccountTypesResponse> {
            return localVarFp.getAccountTypes(options).then((request) => request(axios, basePath));
        },
        /**
         * Gets all accounts and its metadata associated with user
         * @summary Get Accounts
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccounts(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetAccountsResponse> {
            return localVarFp.getAccounts(userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Updates a specific account of the user with metadata.
         * @summary Update Account
         * @param {string} accountId 
         * @param {string} userId 
         * @param {UpdateAccount} updateAccount 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        updateAccount(accountId: string, userId: string, updateAccount: UpdateAccount, options?: RawAxiosRequestConfig): AxiosPromise<UpdateAccount> {
            return localVarFp.updateAccount(accountId, userId, updateAccount, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * AccountsApi - interface
 * @export
 * @interface AccountsApi
 */
export interface AccountsApiInterface {
    /**
     * Adds a new account to the user.
     * @summary Add Account
     * @param {string} userId 
     * @param {UpdateAccount} updateAccount 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountsApiInterface
     */
    addAccount(userId: string, updateAccount: UpdateAccount, options?: RawAxiosRequestConfig): AxiosPromise<AddAccountResponse>;

    /**
     * Marks account as inactive so that its unavailable anymore.
     * @summary Delete Account
     * @param {string} accountId 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountsApiInterface
     */
    deleteAccount(accountId: string, userId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Gets a specific account of the user with metadata.
     * @summary Get Account
     * @param {string} accountId 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountsApiInterface
     */
    getAccount(accountId: string, userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetAccountResponse>;

    /**
     * Retrieves all available account liquidity types
     * @summary Get Account Liquidity Types
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountsApiInterface
     */
    getAccountLiquidityTypes(options?: RawAxiosRequestConfig): AxiosPromise<GetAccountLiquidityTypesResponse>;

    /**
     * Retrieves all available account types
     * @summary Get Account Types
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountsApiInterface
     */
    getAccountTypes(options?: RawAxiosRequestConfig): AxiosPromise<GetAccountTypesResponse>;

    /**
     * Gets all accounts and its metadata associated with user
     * @summary Get Accounts
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountsApiInterface
     */
    getAccounts(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetAccountsResponse>;

    /**
     * Updates a specific account of the user with metadata.
     * @summary Update Account
     * @param {string} accountId 
     * @param {string} userId 
     * @param {UpdateAccount} updateAccount 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountsApiInterface
     */
    updateAccount(accountId: string, userId: string, updateAccount: UpdateAccount, options?: RawAxiosRequestConfig): AxiosPromise<UpdateAccount>;

}

/**
 * AccountsApi - object-oriented interface
 * @export
 * @class AccountsApi
 * @extends {BaseAPI}
 */
export class AccountsApi extends BaseAPI implements AccountsApiInterface {
    /**
     * Adds a new account to the user.
     * @summary Add Account
     * @param {string} userId 
     * @param {UpdateAccount} updateAccount 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountsApi
     */
    public addAccount(userId: string, updateAccount: UpdateAccount, options?: RawAxiosRequestConfig) {
        return AccountsApiFp(this.configuration).addAccount(userId, updateAccount, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Marks account as inactive so that its unavailable anymore.
     * @summary Delete Account
     * @param {string} accountId 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountsApi
     */
    public deleteAccount(accountId: string, userId: string, options?: RawAxiosRequestConfig) {
        return AccountsApiFp(this.configuration).deleteAccount(accountId, userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Gets a specific account of the user with metadata.
     * @summary Get Account
     * @param {string} accountId 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountsApi
     */
    public getAccount(accountId: string, userId: string, options?: RawAxiosRequestConfig) {
        return AccountsApiFp(this.configuration).getAccount(accountId, userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Retrieves all available account liquidity types
     * @summary Get Account Liquidity Types
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountsApi
     */
    public getAccountLiquidityTypes(options?: RawAxiosRequestConfig) {
        return AccountsApiFp(this.configuration).getAccountLiquidityTypes(options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Retrieves all available account types
     * @summary Get Account Types
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountsApi
     */
    public getAccountTypes(options?: RawAxiosRequestConfig) {
        return AccountsApiFp(this.configuration).getAccountTypes(options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Gets all accounts and its metadata associated with user
     * @summary Get Accounts
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountsApi
     */
    public getAccounts(userId: string, options?: RawAxiosRequestConfig) {
        return AccountsApiFp(this.configuration).getAccounts(userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Updates a specific account of the user with metadata.
     * @summary Update Account
     * @param {string} accountId 
     * @param {string} userId 
     * @param {UpdateAccount} updateAccount 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AccountsApi
     */
    public updateAccount(accountId: string, userId: string, updateAccount: UpdateAccount, options?: RawAxiosRequestConfig) {
        return AccountsApiFp(this.configuration).updateAccount(accountId, userId, updateAccount, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * AssetsApi - axios parameter creator
 * @export
 */
export const AssetsApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Gets a shared asset.
         * @summary Get asset
         * @param {number} assetId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAsset: async (assetId: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('getAsset', 'assetId', assetId)
            const localVarPath = `/api/assets/{asset_id}`
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Gets asset pair and its metadata.
         * @summary Get asset pair
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAssetPair: async (assetId: number, referenceId: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('getAssetPair', 'assetId', assetId)
            // verify required parameter 'referenceId' is not null or undefined
            assertParamExists('getAssetPair', 'referenceId', referenceId)
            const localVarPath = `/api/assets/{asset_id}/{reference_id}`
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)))
                .replace(`{${"reference_id"}}`, encodeURIComponent(String(referenceId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Returns the asset\'s latest price in the reference currency, derived by hopping through the asset\'s base pair. Calling this endpoint means the result is a computed conversion, not an exact stored rate.
         * @summary Get converted asset pair (derived)
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAssetPairConverted: async (assetId: number, referenceId: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('getAssetPairConverted', 'assetId', assetId)
            // verify required parameter 'referenceId' is not null or undefined
            assertParamExists('getAssetPairConverted', 'referenceId', referenceId)
            const localVarPath = `/api/assets/{asset_id}/{reference_id}/converted`
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)))
                .replace(`{${"reference_id"}}`, encodeURIComponent(String(referenceId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Returns the asset\'s price series in the reference currency, derived by hopping through the asset\'s base pair. Each historical point is converted at the pair\'s own rate for that date.
         * @summary Get converted asset pair rates series (derived)
         * @param {string} range 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAssetPairConvertedRates: async (range: string, assetId: number, referenceId: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'range' is not null or undefined
            assertParamExists('getAssetPairConvertedRates', 'range', range)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('getAssetPairConvertedRates', 'assetId', assetId)
            // verify required parameter 'referenceId' is not null or undefined
            assertParamExists('getAssetPairConvertedRates', 'referenceId', referenceId)
            const localVarPath = `/api/assets/{asset_id}/{reference_id}/converted/rates`
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)))
                .replace(`{${"reference_id"}}`, encodeURIComponent(String(referenceId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (range !== undefined) {
                localVarQueryParameter['range'] = range;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Gets asset pair rates based on provided query params
         * @summary Get asset pair rates
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {string} [range] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAssetPairRates: async (assetId: number, referenceId: number, range?: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('getAssetPairRates', 'assetId', assetId)
            // verify required parameter 'referenceId' is not null or undefined
            assertParamExists('getAssetPairRates', 'referenceId', referenceId)
            const localVarPath = `/api/assets/{asset_id}/{reference_id}/rates`
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)))
                .replace(`{${"reference_id"}}`, encodeURIComponent(String(referenceId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (range !== undefined) {
                localVarQueryParameter['range'] = range;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Retrieves all available asset types
         * @summary Get asset types
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAssetTypes: async (options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            const localVarPath = `/api/assets/types`;
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Query to search shared assets. Returns a page of results. If no query parameters are provided, returns results sorted by most popular. The equivalent search endpoint for the user assets is not provided, as user assets can be retrieved in full due to it being a small subset.
         * @summary Search assets
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {string} [query] 
         * @param {number} [assetType] Filter by asset type id
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        searchAssets: async (count?: number, start?: number, query?: string, assetType?: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            const localVarPath = `/api/assets`;
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (count !== undefined) {
                localVarQueryParameter['count'] = count;
            }

            if (start !== undefined) {
                localVarQueryParameter['start'] = start;
            }

            if (query !== undefined) {
                localVarQueryParameter['query'] = query;
            }

            if (assetType !== undefined) {
                localVarQueryParameter['asset_type'] = assetType;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * AssetsApi - functional programming interface
 * @export
 */
export const AssetsApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = AssetsApiAxiosParamCreator(configuration)
    return {
        /**
         * Gets a shared asset.
         * @summary Get asset
         * @param {number} assetId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAsset(assetId: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetAssetResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAsset(assetId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AssetsApi.getAsset']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Gets asset pair and its metadata.
         * @summary Get asset pair
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAssetPair(assetId: number, referenceId: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetAssetPairResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAssetPair(assetId, referenceId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AssetsApi.getAssetPair']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Returns the asset\'s latest price in the reference currency, derived by hopping through the asset\'s base pair. Calling this endpoint means the result is a computed conversion, not an exact stored rate.
         * @summary Get converted asset pair (derived)
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAssetPairConverted(assetId: number, referenceId: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AssetPairMetadata>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAssetPairConverted(assetId, referenceId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AssetsApi.getAssetPairConverted']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Returns the asset\'s price series in the reference currency, derived by hopping through the asset\'s base pair. Each historical point is converted at the pair\'s own rate for that date.
         * @summary Get converted asset pair rates series (derived)
         * @param {string} range 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAssetPairConvertedRates(range: string, assetId: number, referenceId: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetAssetPairRatesResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAssetPairConvertedRates(range, assetId, referenceId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AssetsApi.getAssetPairConvertedRates']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Gets asset pair rates based on provided query params
         * @summary Get asset pair rates
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {string} [range] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAssetPairRates(assetId: number, referenceId: number, range?: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetAssetPairRatesResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAssetPairRates(assetId, referenceId, range, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AssetsApi.getAssetPairRates']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Retrieves all available asset types
         * @summary Get asset types
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAssetTypes(options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AssetLookupTables>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAssetTypes(options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AssetsApi.getAssetTypes']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Query to search shared assets. Returns a page of results. If no query parameters are provided, returns results sorted by most popular. The equivalent search endpoint for the user assets is not provided, as user assets can be retrieved in full due to it being a small subset.
         * @summary Search assets
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {string} [query] 
         * @param {number} [assetType] Filter by asset type id
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async searchAssets(count?: number, start?: number, query?: string, assetType?: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AssetsPage>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.searchAssets(count, start, query, assetType, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AssetsApi.searchAssets']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * AssetsApi - factory interface
 * @export
 */
export const AssetsApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = AssetsApiFp(configuration)
    return {
        /**
         * Gets a shared asset.
         * @summary Get asset
         * @param {number} assetId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAsset(assetId: number, options?: RawAxiosRequestConfig): AxiosPromise<GetAssetResponse> {
            return localVarFp.getAsset(assetId, options).then((request) => request(axios, basePath));
        },
        /**
         * Gets asset pair and its metadata.
         * @summary Get asset pair
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAssetPair(assetId: number, referenceId: number, options?: RawAxiosRequestConfig): AxiosPromise<GetAssetPairResponse> {
            return localVarFp.getAssetPair(assetId, referenceId, options).then((request) => request(axios, basePath));
        },
        /**
         * Returns the asset\'s latest price in the reference currency, derived by hopping through the asset\'s base pair. Calling this endpoint means the result is a computed conversion, not an exact stored rate.
         * @summary Get converted asset pair (derived)
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAssetPairConverted(assetId: number, referenceId: number, options?: RawAxiosRequestConfig): AxiosPromise<AssetPairMetadata> {
            return localVarFp.getAssetPairConverted(assetId, referenceId, options).then((request) => request(axios, basePath));
        },
        /**
         * Returns the asset\'s price series in the reference currency, derived by hopping through the asset\'s base pair. Each historical point is converted at the pair\'s own rate for that date.
         * @summary Get converted asset pair rates series (derived)
         * @param {string} range 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAssetPairConvertedRates(range: string, assetId: number, referenceId: number, options?: RawAxiosRequestConfig): AxiosPromise<GetAssetPairRatesResponse> {
            return localVarFp.getAssetPairConvertedRates(range, assetId, referenceId, options).then((request) => request(axios, basePath));
        },
        /**
         * Gets asset pair rates based on provided query params
         * @summary Get asset pair rates
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {string} [range] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAssetPairRates(assetId: number, referenceId: number, range?: string, options?: RawAxiosRequestConfig): AxiosPromise<GetAssetPairRatesResponse> {
            return localVarFp.getAssetPairRates(assetId, referenceId, range, options).then((request) => request(axios, basePath));
        },
        /**
         * Retrieves all available asset types
         * @summary Get asset types
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAssetTypes(options?: RawAxiosRequestConfig): AxiosPromise<AssetLookupTables> {
            return localVarFp.getAssetTypes(options).then((request) => request(axios, basePath));
        },
        /**
         * Query to search shared assets. Returns a page of results. If no query parameters are provided, returns results sorted by most popular. The equivalent search endpoint for the user assets is not provided, as user assets can be retrieved in full due to it being a small subset.
         * @summary Search assets
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {string} [query] 
         * @param {number} [assetType] Filter by asset type id
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        searchAssets(count?: number, start?: number, query?: string, assetType?: number, options?: RawAxiosRequestConfig): AxiosPromise<AssetsPage> {
            return localVarFp.searchAssets(count, start, query, assetType, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * AssetsApi - interface
 * @export
 * @interface AssetsApi
 */
export interface AssetsApiInterface {
    /**
     * Gets a shared asset.
     * @summary Get asset
     * @param {number} assetId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AssetsApiInterface
     */
    getAsset(assetId: number, options?: RawAxiosRequestConfig): AxiosPromise<GetAssetResponse>;

    /**
     * Gets asset pair and its metadata.
     * @summary Get asset pair
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AssetsApiInterface
     */
    getAssetPair(assetId: number, referenceId: number, options?: RawAxiosRequestConfig): AxiosPromise<GetAssetPairResponse>;

    /**
     * Returns the asset\'s latest price in the reference currency, derived by hopping through the asset\'s base pair. Calling this endpoint means the result is a computed conversion, not an exact stored rate.
     * @summary Get converted asset pair (derived)
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AssetsApiInterface
     */
    getAssetPairConverted(assetId: number, referenceId: number, options?: RawAxiosRequestConfig): AxiosPromise<AssetPairMetadata>;

    /**
     * Returns the asset\'s price series in the reference currency, derived by hopping through the asset\'s base pair. Each historical point is converted at the pair\'s own rate for that date.
     * @summary Get converted asset pair rates series (derived)
     * @param {string} range 
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AssetsApiInterface
     */
    getAssetPairConvertedRates(range: string, assetId: number, referenceId: number, options?: RawAxiosRequestConfig): AxiosPromise<GetAssetPairRatesResponse>;

    /**
     * Gets asset pair rates based on provided query params
     * @summary Get asset pair rates
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {string} [range] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AssetsApiInterface
     */
    getAssetPairRates(assetId: number, referenceId: number, range?: string, options?: RawAxiosRequestConfig): AxiosPromise<GetAssetPairRatesResponse>;

    /**
     * Retrieves all available asset types
     * @summary Get asset types
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AssetsApiInterface
     */
    getAssetTypes(options?: RawAxiosRequestConfig): AxiosPromise<AssetLookupTables>;

    /**
     * Query to search shared assets. Returns a page of results. If no query parameters are provided, returns results sorted by most popular. The equivalent search endpoint for the user assets is not provided, as user assets can be retrieved in full due to it being a small subset.
     * @summary Search assets
     * @param {number} [count] 
     * @param {number} [start] 
     * @param {string} [query] 
     * @param {number} [assetType] Filter by asset type id
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AssetsApiInterface
     */
    searchAssets(count?: number, start?: number, query?: string, assetType?: number, options?: RawAxiosRequestConfig): AxiosPromise<AssetsPage>;

}

/**
 * AssetsApi - object-oriented interface
 * @export
 * @class AssetsApi
 * @extends {BaseAPI}
 */
export class AssetsApi extends BaseAPI implements AssetsApiInterface {
    /**
     * Gets a shared asset.
     * @summary Get asset
     * @param {number} assetId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AssetsApi
     */
    public getAsset(assetId: number, options?: RawAxiosRequestConfig) {
        return AssetsApiFp(this.configuration).getAsset(assetId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Gets asset pair and its metadata.
     * @summary Get asset pair
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AssetsApi
     */
    public getAssetPair(assetId: number, referenceId: number, options?: RawAxiosRequestConfig) {
        return AssetsApiFp(this.configuration).getAssetPair(assetId, referenceId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Returns the asset\'s latest price in the reference currency, derived by hopping through the asset\'s base pair. Calling this endpoint means the result is a computed conversion, not an exact stored rate.
     * @summary Get converted asset pair (derived)
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AssetsApi
     */
    public getAssetPairConverted(assetId: number, referenceId: number, options?: RawAxiosRequestConfig) {
        return AssetsApiFp(this.configuration).getAssetPairConverted(assetId, referenceId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Returns the asset\'s price series in the reference currency, derived by hopping through the asset\'s base pair. Each historical point is converted at the pair\'s own rate for that date.
     * @summary Get converted asset pair rates series (derived)
     * @param {string} range 
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AssetsApi
     */
    public getAssetPairConvertedRates(range: string, assetId: number, referenceId: number, options?: RawAxiosRequestConfig) {
        return AssetsApiFp(this.configuration).getAssetPairConvertedRates(range, assetId, referenceId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Gets asset pair rates based on provided query params
     * @summary Get asset pair rates
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {string} [range] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AssetsApi
     */
    public getAssetPairRates(assetId: number, referenceId: number, range?: string, options?: RawAxiosRequestConfig) {
        return AssetsApiFp(this.configuration).getAssetPairRates(assetId, referenceId, range, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Retrieves all available asset types
     * @summary Get asset types
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AssetsApi
     */
    public getAssetTypes(options?: RawAxiosRequestConfig) {
        return AssetsApiFp(this.configuration).getAssetTypes(options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Query to search shared assets. Returns a page of results. If no query parameters are provided, returns results sorted by most popular. The equivalent search endpoint for the user assets is not provided, as user assets can be retrieved in full due to it being a small subset.
     * @summary Search assets
     * @param {number} [count] 
     * @param {number} [start] 
     * @param {string} [query] 
     * @param {number} [assetType] Filter by asset type id
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AssetsApi
     */
    public searchAssets(count?: number, start?: number, query?: string, assetType?: number, options?: RawAxiosRequestConfig) {
        return AssetsApiFp(this.configuration).searchAssets(count, start, query, assetType, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * AuthenticationApi - axios parameter creator
 * @export
 */
export const AuthenticationApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Returns the authenticated user\'s identity, role, and metadata.
         * @summary Get current user
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getMe: async (options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            const localVarPath = `/api/auth/me`;
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Posting login details to this query will return an authentication token used in most of the requests. When the `X-Sverto-Client: native` header is present, the refresh token is returned in the response body instead of a cookie.
         * @summary Authenticate
         * @param {LoginDetails} loginDetails 
         * @param {string | null} [xSvertoClient] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postLoginDetails: async (loginDetails: LoginDetails, xSvertoClient?: string | null, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'loginDetails' is not null or undefined
            assertParamExists('postLoginDetails', 'loginDetails', loginDetails)
            const localVarPath = `/api/auth`;
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            if (xSvertoClient != null) {
                localVarHeaderParameter['X-Sverto-Client'] = String(xSvertoClient);
            }
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(loginDetails, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Revokes all refresh tokens for the authenticated user and clears the refresh token cookie. Native clients may send the refresh token in the request body for API symmetry.
         * @summary Logout
         * @param {string | null} [xSvertoClient] 
         * @param {RefreshTokenRequest} [refreshTokenRequest] Optional body for native clients
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postLogout: async (xSvertoClient?: string | null, refreshTokenRequest?: RefreshTokenRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            const localVarPath = `/api/auth/logout`;
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            if (xSvertoClient != null) {
                localVarHeaderParameter['X-Sverto-Client'] = String(xSvertoClient);
            }
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(refreshTokenRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Uses the httpOnly refresh_token cookie to issue a new access token and rotate the refresh token. Native clients may instead send the refresh token in the request body.
         * @summary Refresh access token
         * @param {string | null} [xSvertoClient] 
         * @param {RefreshTokenRequest} [refreshTokenRequest] Optional body for native clients; cookie is used when body is absent
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postRefreshToken: async (xSvertoClient?: string | null, refreshTokenRequest?: RefreshTokenRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            const localVarPath = `/api/auth/refresh`;
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            if (xSvertoClient != null) {
                localVarHeaderParameter['X-Sverto-Client'] = String(xSvertoClient);
            }
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(refreshTokenRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * AuthenticationApi - functional programming interface
 * @export
 */
export const AuthenticationApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = AuthenticationApiAxiosParamCreator(configuration)
    return {
        /**
         * Returns the authenticated user\'s identity, role, and metadata.
         * @summary Get current user
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getMe(options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AuthMe>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getMe(options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AuthenticationApi.getMe']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Posting login details to this query will return an authentication token used in most of the requests. When the `X-Sverto-Client: native` header is present, the refresh token is returned in the response body instead of a cookie.
         * @summary Authenticate
         * @param {LoginDetails} loginDetails 
         * @param {string | null} [xSvertoClient] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async postLoginDetails(loginDetails: LoginDetails, xSvertoClient?: string | null, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<Auth>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.postLoginDetails(loginDetails, xSvertoClient, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AuthenticationApi.postLoginDetails']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Revokes all refresh tokens for the authenticated user and clears the refresh token cookie. Native clients may send the refresh token in the request body for API symmetry.
         * @summary Logout
         * @param {string | null} [xSvertoClient] 
         * @param {RefreshTokenRequest} [refreshTokenRequest] Optional body for native clients
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async postLogout(xSvertoClient?: string | null, refreshTokenRequest?: RefreshTokenRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.postLogout(xSvertoClient, refreshTokenRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AuthenticationApi.postLogout']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Uses the httpOnly refresh_token cookie to issue a new access token and rotate the refresh token. Native clients may instead send the refresh token in the request body.
         * @summary Refresh access token
         * @param {string | null} [xSvertoClient] 
         * @param {RefreshTokenRequest} [refreshTokenRequest] Optional body for native clients; cookie is used when body is absent
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async postRefreshToken(xSvertoClient?: string | null, refreshTokenRequest?: RefreshTokenRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<Auth>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.postRefreshToken(xSvertoClient, refreshTokenRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['AuthenticationApi.postRefreshToken']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * AuthenticationApi - factory interface
 * @export
 */
export const AuthenticationApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = AuthenticationApiFp(configuration)
    return {
        /**
         * Returns the authenticated user\'s identity, role, and metadata.
         * @summary Get current user
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getMe(options?: RawAxiosRequestConfig): AxiosPromise<AuthMe> {
            return localVarFp.getMe(options).then((request) => request(axios, basePath));
        },
        /**
         * Posting login details to this query will return an authentication token used in most of the requests. When the `X-Sverto-Client: native` header is present, the refresh token is returned in the response body instead of a cookie.
         * @summary Authenticate
         * @param {LoginDetails} loginDetails 
         * @param {string | null} [xSvertoClient] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postLoginDetails(loginDetails: LoginDetails, xSvertoClient?: string | null, options?: RawAxiosRequestConfig): AxiosPromise<Auth> {
            return localVarFp.postLoginDetails(loginDetails, xSvertoClient, options).then((request) => request(axios, basePath));
        },
        /**
         * Revokes all refresh tokens for the authenticated user and clears the refresh token cookie. Native clients may send the refresh token in the request body for API symmetry.
         * @summary Logout
         * @param {string | null} [xSvertoClient] 
         * @param {RefreshTokenRequest} [refreshTokenRequest] Optional body for native clients
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postLogout(xSvertoClient?: string | null, refreshTokenRequest?: RefreshTokenRequest, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.postLogout(xSvertoClient, refreshTokenRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Uses the httpOnly refresh_token cookie to issue a new access token and rotate the refresh token. Native clients may instead send the refresh token in the request body.
         * @summary Refresh access token
         * @param {string | null} [xSvertoClient] 
         * @param {RefreshTokenRequest} [refreshTokenRequest] Optional body for native clients; cookie is used when body is absent
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postRefreshToken(xSvertoClient?: string | null, refreshTokenRequest?: RefreshTokenRequest, options?: RawAxiosRequestConfig): AxiosPromise<Auth> {
            return localVarFp.postRefreshToken(xSvertoClient, refreshTokenRequest, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * AuthenticationApi - interface
 * @export
 * @interface AuthenticationApi
 */
export interface AuthenticationApiInterface {
    /**
     * Returns the authenticated user\'s identity, role, and metadata.
     * @summary Get current user
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AuthenticationApiInterface
     */
    getMe(options?: RawAxiosRequestConfig): AxiosPromise<AuthMe>;

    /**
     * Posting login details to this query will return an authentication token used in most of the requests. When the `X-Sverto-Client: native` header is present, the refresh token is returned in the response body instead of a cookie.
     * @summary Authenticate
     * @param {LoginDetails} loginDetails 
     * @param {string | null} [xSvertoClient] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AuthenticationApiInterface
     */
    postLoginDetails(loginDetails: LoginDetails, xSvertoClient?: string | null, options?: RawAxiosRequestConfig): AxiosPromise<Auth>;

    /**
     * Revokes all refresh tokens for the authenticated user and clears the refresh token cookie. Native clients may send the refresh token in the request body for API symmetry.
     * @summary Logout
     * @param {string | null} [xSvertoClient] 
     * @param {RefreshTokenRequest} [refreshTokenRequest] Optional body for native clients
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AuthenticationApiInterface
     */
    postLogout(xSvertoClient?: string | null, refreshTokenRequest?: RefreshTokenRequest, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Uses the httpOnly refresh_token cookie to issue a new access token and rotate the refresh token. Native clients may instead send the refresh token in the request body.
     * @summary Refresh access token
     * @param {string | null} [xSvertoClient] 
     * @param {RefreshTokenRequest} [refreshTokenRequest] Optional body for native clients; cookie is used when body is absent
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AuthenticationApiInterface
     */
    postRefreshToken(xSvertoClient?: string | null, refreshTokenRequest?: RefreshTokenRequest, options?: RawAxiosRequestConfig): AxiosPromise<Auth>;

}

/**
 * AuthenticationApi - object-oriented interface
 * @export
 * @class AuthenticationApi
 * @extends {BaseAPI}
 */
export class AuthenticationApi extends BaseAPI implements AuthenticationApiInterface {
    /**
     * Returns the authenticated user\'s identity, role, and metadata.
     * @summary Get current user
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AuthenticationApi
     */
    public getMe(options?: RawAxiosRequestConfig) {
        return AuthenticationApiFp(this.configuration).getMe(options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Posting login details to this query will return an authentication token used in most of the requests. When the `X-Sverto-Client: native` header is present, the refresh token is returned in the response body instead of a cookie.
     * @summary Authenticate
     * @param {LoginDetails} loginDetails 
     * @param {string | null} [xSvertoClient] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AuthenticationApi
     */
    public postLoginDetails(loginDetails: LoginDetails, xSvertoClient?: string | null, options?: RawAxiosRequestConfig) {
        return AuthenticationApiFp(this.configuration).postLoginDetails(loginDetails, xSvertoClient, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Revokes all refresh tokens for the authenticated user and clears the refresh token cookie. Native clients may send the refresh token in the request body for API symmetry.
     * @summary Logout
     * @param {string | null} [xSvertoClient] 
     * @param {RefreshTokenRequest} [refreshTokenRequest] Optional body for native clients
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AuthenticationApi
     */
    public postLogout(xSvertoClient?: string | null, refreshTokenRequest?: RefreshTokenRequest, options?: RawAxiosRequestConfig) {
        return AuthenticationApiFp(this.configuration).postLogout(xSvertoClient, refreshTokenRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Uses the httpOnly refresh_token cookie to issue a new access token and rotate the refresh token. Native clients may instead send the refresh token in the request body.
     * @summary Refresh access token
     * @param {string | null} [xSvertoClient] 
     * @param {RefreshTokenRequest} [refreshTokenRequest] Optional body for native clients; cookie is used when body is absent
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof AuthenticationApi
     */
    public postRefreshToken(xSvertoClient?: string | null, refreshTokenRequest?: RefreshTokenRequest, options?: RawAxiosRequestConfig) {
        return AuthenticationApiFp(this.configuration).postRefreshToken(xSvertoClient, refreshTokenRequest, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * CategoriesApi - axios parameter creator
 * @export
 */
export const CategoriesApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Retrieves all shared category types. Does not include user-specific category types.
         * @summary Get Category Types
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getCategoryTypes: async (options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            const localVarPath = `/api/categories/types`;
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Retrieves a paginated list of categories accessible to the user. Includes both global categories and user-specific categories. Supports searching by category name or type name, and filtering by type ID.
         * @summary Search Categories
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {string} [query] 
         * @param {number} [typeId] Filter by category type ID
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        searchCategories: async (count?: number, start?: number, query?: string, typeId?: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            const localVarPath = `/api/categories`;
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (count !== undefined) {
                localVarQueryParameter['count'] = count;
            }

            if (start !== undefined) {
                localVarQueryParameter['start'] = start;
            }

            if (query !== undefined) {
                localVarQueryParameter['query'] = query;
            }

            if (typeId !== undefined) {
                localVarQueryParameter['type_id'] = typeId;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * CategoriesApi - functional programming interface
 * @export
 */
export const CategoriesApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = CategoriesApiAxiosParamCreator(configuration)
    return {
        /**
         * Retrieves all shared category types. Does not include user-specific category types.
         * @summary Get Category Types
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getCategoryTypes(options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<CategoryMetadataLookupTables>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getCategoryTypes(options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['CategoriesApi.getCategoryTypes']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Retrieves a paginated list of categories accessible to the user. Includes both global categories and user-specific categories. Supports searching by category name or type name, and filtering by type ID.
         * @summary Search Categories
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {string} [query] 
         * @param {number} [typeId] Filter by category type ID
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async searchCategories(count?: number, start?: number, query?: string, typeId?: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<SearchCategoriesResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.searchCategories(count, start, query, typeId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['CategoriesApi.searchCategories']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * CategoriesApi - factory interface
 * @export
 */
export const CategoriesApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = CategoriesApiFp(configuration)
    return {
        /**
         * Retrieves all shared category types. Does not include user-specific category types.
         * @summary Get Category Types
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getCategoryTypes(options?: RawAxiosRequestConfig): AxiosPromise<CategoryMetadataLookupTables> {
            return localVarFp.getCategoryTypes(options).then((request) => request(axios, basePath));
        },
        /**
         * Retrieves a paginated list of categories accessible to the user. Includes both global categories and user-specific categories. Supports searching by category name or type name, and filtering by type ID.
         * @summary Search Categories
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {string} [query] 
         * @param {number} [typeId] Filter by category type ID
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        searchCategories(count?: number, start?: number, query?: string, typeId?: number, options?: RawAxiosRequestConfig): AxiosPromise<SearchCategoriesResponse> {
            return localVarFp.searchCategories(count, start, query, typeId, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * CategoriesApi - interface
 * @export
 * @interface CategoriesApi
 */
export interface CategoriesApiInterface {
    /**
     * Retrieves all shared category types. Does not include user-specific category types.
     * @summary Get Category Types
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof CategoriesApiInterface
     */
    getCategoryTypes(options?: RawAxiosRequestConfig): AxiosPromise<CategoryMetadataLookupTables>;

    /**
     * Retrieves a paginated list of categories accessible to the user. Includes both global categories and user-specific categories. Supports searching by category name or type name, and filtering by type ID.
     * @summary Search Categories
     * @param {number} [count] 
     * @param {number} [start] 
     * @param {string} [query] 
     * @param {number} [typeId] Filter by category type ID
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof CategoriesApiInterface
     */
    searchCategories(count?: number, start?: number, query?: string, typeId?: number, options?: RawAxiosRequestConfig): AxiosPromise<SearchCategoriesResponse>;

}

/**
 * CategoriesApi - object-oriented interface
 * @export
 * @class CategoriesApi
 * @extends {BaseAPI}
 */
export class CategoriesApi extends BaseAPI implements CategoriesApiInterface {
    /**
     * Retrieves all shared category types. Does not include user-specific category types.
     * @summary Get Category Types
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof CategoriesApi
     */
    public getCategoryTypes(options?: RawAxiosRequestConfig) {
        return CategoriesApiFp(this.configuration).getCategoryTypes(options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Retrieves a paginated list of categories accessible to the user. Includes both global categories and user-specific categories. Supports searching by category name or type name, and filtering by type ID.
     * @summary Search Categories
     * @param {number} [count] 
     * @param {number} [start] 
     * @param {string} [query] 
     * @param {number} [typeId] Filter by category type ID
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof CategoriesApi
     */
    public searchCategories(count?: number, start?: number, query?: string, typeId?: number, options?: RawAxiosRequestConfig) {
        return CategoriesApiFp(this.configuration).searchCategories(count, start, query, typeId, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * ConfigurationApi - axios parameter creator
 * @export
 */
export const ConfigurationApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Returns the server\'s auth provider mode and version. Public endpoint, no authentication required.
         * @summary Get server configuration
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getConfig: async (options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            const localVarPath = `/api/config`;
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * ConfigurationApi - functional programming interface
 * @export
 */
export const ConfigurationApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = ConfigurationApiAxiosParamCreator(configuration)
    return {
        /**
         * Returns the server\'s auth provider mode and version. Public endpoint, no authentication required.
         * @summary Get server configuration
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getConfig(options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<ServerConfig>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getConfig(options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConfigurationApi.getConfig']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * ConfigurationApi - factory interface
 * @export
 */
export const ConfigurationApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = ConfigurationApiFp(configuration)
    return {
        /**
         * Returns the server\'s auth provider mode and version. Public endpoint, no authentication required.
         * @summary Get server configuration
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getConfig(options?: RawAxiosRequestConfig): AxiosPromise<ServerConfig> {
            return localVarFp.getConfig(options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * ConfigurationApi - interface
 * @export
 * @interface ConfigurationApi
 */
export interface ConfigurationApiInterface {
    /**
     * Returns the server\'s auth provider mode and version. Public endpoint, no authentication required.
     * @summary Get server configuration
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConfigurationApiInterface
     */
    getConfig(options?: RawAxiosRequestConfig): AxiosPromise<ServerConfig>;

}

/**
 * ConfigurationApi - object-oriented interface
 * @export
 * @class ConfigurationApi
 * @extends {BaseAPI}
 */
export class ConfigurationApi extends BaseAPI implements ConfigurationApiInterface {
    /**
     * Returns the server\'s auth provider mode and version. Public endpoint, no authentication required.
     * @summary Get server configuration
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConfigurationApi
     */
    public getConfig(options?: RawAxiosRequestConfig) {
        return ConfigurationApiFp(this.configuration).getConfig(options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * ConnectorsApi - axios parameter creator
 * @export
 */
export const ConnectorsApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Completes an OAuth session with the provider redirect result. Consent denial is a valid outcome and returns 200 with status `denied` — not an error response.
         * @summary Complete OAuth Session
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {string} sessionId Id of the OAuth session to complete.
         * @param {CompleteOAuthSessionRequest} completeOAuthSessionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        completeOauthSession: async (userId: string, connectionId: string, sessionId: string, completeOAuthSessionRequest: CompleteOAuthSessionRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('completeOauthSession', 'userId', userId)
            // verify required parameter 'connectionId' is not null or undefined
            assertParamExists('completeOauthSession', 'connectionId', connectionId)
            // verify required parameter 'sessionId' is not null or undefined
            assertParamExists('completeOauthSession', 'sessionId', sessionId)
            // verify required parameter 'completeOAuthSessionRequest' is not null or undefined
            assertParamExists('completeOauthSession', 'completeOAuthSessionRequest', completeOAuthSessionRequest)
            const localVarPath = `/api/users/{user_id}/connectors/connections/{connection_id}/oauth/sessions/{session_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"connection_id"}}`, encodeURIComponent(String(connectionId)))
                .replace(`{${"session_id"}}`, encodeURIComponent(String(sessionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(completeOAuthSessionRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Creates a new binding between a connection and a provider account, active at once.
         * @summary Create Binding
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {CreateBindingRequest} createBindingRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createBinding: async (userId: string, connectionId: string, createBindingRequest: CreateBindingRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('createBinding', 'userId', userId)
            // verify required parameter 'connectionId' is not null or undefined
            assertParamExists('createBinding', 'connectionId', connectionId)
            // verify required parameter 'createBindingRequest' is not null or undefined
            assertParamExists('createBinding', 'createBindingRequest', createBindingRequest)
            const localVarPath = `/api/users/{user_id}/connectors/connections/{connection_id}/bindings`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"connection_id"}}`, encodeURIComponent(String(connectionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(createBindingRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Creates a new connector connection for the user.
         * @summary Create Connection
         * @param {string} userId 
         * @param {CreateConnectionRequest} createConnectionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createConnection: async (userId: string, createConnectionRequest: CreateConnectionRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('createConnection', 'userId', userId)
            // verify required parameter 'createConnectionRequest' is not null or undefined
            assertParamExists('createConnection', 'createConnectionRequest', createConnectionRequest)
            const localVarPath = `/api/users/{user_id}/connectors/connections`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(createConnectionRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Links provider accounts of a connection to Sverto accounts through a new import session built from their fetched history. The links stay pending, and sync leaves them alone, until the session is applied; deleting the session removes them. Only connections whose accounts link by import (`links_by_import`) import; the others link accounts directly.
         * @summary Import Connection Accounts
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {CreateConnectorImportRequest} createConnectorImportRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createConnectorImport: async (userId: string, connectionId: string, createConnectorImportRequest: CreateConnectorImportRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('createConnectorImport', 'userId', userId)
            // verify required parameter 'connectionId' is not null or undefined
            assertParamExists('createConnectorImport', 'connectionId', connectionId)
            // verify required parameter 'createConnectorImportRequest' is not null or undefined
            assertParamExists('createConnectorImport', 'createConnectorImportRequest', createConnectorImportRequest)
            const localVarPath = `/api/users/{user_id}/connectors/connections/{connection_id}/imports`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"connection_id"}}`, encodeURIComponent(String(connectionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(createConnectorImportRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Creates an OAuth authorization session for a connection and returns the provider consent URL.
         * @summary Create OAuth Session
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {CreateOAuthSessionRequest} createOAuthSessionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createOauthSession: async (userId: string, connectionId: string, createOAuthSessionRequest: CreateOAuthSessionRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('createOauthSession', 'userId', userId)
            // verify required parameter 'connectionId' is not null or undefined
            assertParamExists('createOauthSession', 'connectionId', connectionId)
            // verify required parameter 'createOAuthSessionRequest' is not null or undefined
            assertParamExists('createOauthSession', 'createOAuthSessionRequest', createOAuthSessionRequest)
            const localVarPath = `/api/users/{user_id}/connectors/connections/{connection_id}/oauth/sessions`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"connection_id"}}`, encodeURIComponent(String(connectionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(createOAuthSessionRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Deletes a binding.
         * @summary Delete Binding
         * @param {string} bindingId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteBinding: async (bindingId: string, userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'bindingId' is not null or undefined
            assertParamExists('deleteBinding', 'bindingId', bindingId)
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('deleteBinding', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/connectors/bindings/{binding_id}`
                .replace(`{${"binding_id"}}`, encodeURIComponent(String(bindingId)))
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Gets a specific binding by ID.
         * @summary Get Binding
         * @param {string} bindingId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getBinding: async (bindingId: string, userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'bindingId' is not null or undefined
            assertParamExists('getBinding', 'bindingId', bindingId)
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getBinding', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/connectors/bindings/{binding_id}`
                .replace(`{${"binding_id"}}`, encodeURIComponent(String(bindingId)))
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Reads the resumable sync checkpoint (cursor + last committed sync time) for a binding.
         * @summary Get Sync Checkpoint
         * @param {string} userId 
         * @param {string} bindingId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getSyncCheckpoint: async (userId: string, bindingId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getSyncCheckpoint', 'userId', userId)
            // verify required parameter 'bindingId' is not null or undefined
            assertParamExists('getSyncCheckpoint', 'bindingId', bindingId)
            const localVarPath = `/api/users/{user_id}/connectors/bindings/{binding_id}/sync-checkpoint`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"binding_id"}}`, encodeURIComponent(String(bindingId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Ingests client-supplied raw provider data for a ClientSupplied-mode binding.
         * @summary Ingest Transactions
         * @param {string} userId 
         * @param {string} bindingId 
         * @param {IngestTransactionsRequest} ingestTransactionsRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        ingestTransactions: async (userId: string, bindingId: string, ingestTransactionsRequest: IngestTransactionsRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('ingestTransactions', 'userId', userId)
            // verify required parameter 'bindingId' is not null or undefined
            assertParamExists('ingestTransactions', 'bindingId', bindingId)
            // verify required parameter 'ingestTransactionsRequest' is not null or undefined
            assertParamExists('ingestTransactions', 'ingestTransactionsRequest', ingestTransactionsRequest)
            const localVarPath = `/api/users/{user_id}/connectors/bindings/{binding_id}/ingest`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"binding_id"}}`, encodeURIComponent(String(bindingId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(ingestTransactionsRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Lists banks (ASPSPs) available through a provider for a country. Only the `enablebanking` provider supports bank discovery.
         * @summary List ASPSPs
         * @param {string} userId 
         * @param {string} providerKind Kind of the provider to discover banks for.
         * @param {string} country 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listAspsps: async (userId: string, providerKind: string, country: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('listAspsps', 'userId', userId)
            // verify required parameter 'providerKind' is not null or undefined
            assertParamExists('listAspsps', 'providerKind', providerKind)
            // verify required parameter 'country' is not null or undefined
            assertParamExists('listAspsps', 'country', country)
            const localVarPath = `/api/users/{user_id}/connectors/providers/{provider_kind}/aspsps`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"provider_kind"}}`, encodeURIComponent(String(providerKind)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (country !== undefined) {
                localVarQueryParameter['country'] = country;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Gets all bindings associated with the user.
         * @summary List Bindings
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listBindings: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('listBindings', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/connectors/bindings`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Gets all connector connections associated with the user.
         * @summary List Connections
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listConnections: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('listConnections', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/connectors/connections`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Lists mapped transactions from the fetched archive for a provider account.
         * @summary List Provider Account Transactions
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {string} providerAccountId External id of the provider account.
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listProviderAccountTransactions: async (userId: string, connectionId: string, providerAccountId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('listProviderAccountTransactions', 'userId', userId)
            // verify required parameter 'connectionId' is not null or undefined
            assertParamExists('listProviderAccountTransactions', 'connectionId', connectionId)
            // verify required parameter 'providerAccountId' is not null or undefined
            assertParamExists('listProviderAccountTransactions', 'providerAccountId', providerAccountId)
            const localVarPath = `/api/users/{user_id}/connectors/connections/{connection_id}/accounts/{provider_account_id}/transactions`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"connection_id"}}`, encodeURIComponent(String(connectionId)))
                .replace(`{${"provider_account_id"}}`, encodeURIComponent(String(providerAccountId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Lists available provider accounts for a connection.
         * @summary List Provider Accounts
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listProviderAccounts: async (userId: string, connectionId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('listProviderAccounts', 'userId', userId)
            // verify required parameter 'connectionId' is not null or undefined
            assertParamExists('listProviderAccounts', 'connectionId', connectionId)
            const localVarPath = `/api/users/{user_id}/connectors/connections/{connection_id}/accounts`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"connection_id"}}`, encodeURIComponent(String(connectionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Revokes a specific connector connection.
         * @summary Revoke Connection
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        revokeConnection: async (userId: string, connectionId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('revokeConnection', 'userId', userId)
            // verify required parameter 'connectionId' is not null or undefined
            assertParamExists('revokeConnection', 'connectionId', connectionId)
            const localVarPath = `/api/users/{user_id}/connectors/connections/{connection_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"connection_id"}}`, encodeURIComponent(String(connectionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Triggers a sync for a binding. Stored mode enqueues a job, transient mode is synchronous.
         * @summary Sync Binding
         * @param {string} userId 
         * @param {string} bindingId 
         * @param {SyncBindingRequest} syncBindingRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        syncBinding: async (userId: string, bindingId: string, syncBindingRequest: SyncBindingRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('syncBinding', 'userId', userId)
            // verify required parameter 'bindingId' is not null or undefined
            assertParamExists('syncBinding', 'bindingId', bindingId)
            // verify required parameter 'syncBindingRequest' is not null or undefined
            assertParamExists('syncBinding', 'syncBindingRequest', syncBindingRequest)
            const localVarPath = `/api/users/{user_id}/connectors/bindings/{binding_id}/sync`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"binding_id"}}`, encodeURIComponent(String(bindingId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(syncBindingRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Updates a binding\'s write mode and status.
         * @summary Update Binding
         * @param {string} bindingId 
         * @param {string} userId 
         * @param {UpdateBindingRequest} updateBindingRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        updateBinding: async (bindingId: string, userId: string, updateBindingRequest: UpdateBindingRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'bindingId' is not null or undefined
            assertParamExists('updateBinding', 'bindingId', bindingId)
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('updateBinding', 'userId', userId)
            // verify required parameter 'updateBindingRequest' is not null or undefined
            assertParamExists('updateBinding', 'updateBindingRequest', updateBindingRequest)
            const localVarPath = `/api/users/{user_id}/connectors/bindings/{binding_id}`
                .replace(`{${"binding_id"}}`, encodeURIComponent(String(bindingId)))
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(updateBindingRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * ConnectorsApi - functional programming interface
 * @export
 */
export const ConnectorsApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = ConnectorsApiAxiosParamCreator(configuration)
    return {
        /**
         * Completes an OAuth session with the provider redirect result. Consent denial is a valid outcome and returns 200 with status `denied` — not an error response.
         * @summary Complete OAuth Session
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {string} sessionId Id of the OAuth session to complete.
         * @param {CompleteOAuthSessionRequest} completeOAuthSessionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async completeOauthSession(userId: string, connectionId: string, sessionId: string, completeOAuthSessionRequest: CompleteOAuthSessionRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<CompleteOAuthSessionResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.completeOauthSession(userId, connectionId, sessionId, completeOAuthSessionRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.completeOauthSession']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Creates a new binding between a connection and a provider account, active at once.
         * @summary Create Binding
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {CreateBindingRequest} createBindingRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async createBinding(userId: string, connectionId: string, createBindingRequest: CreateBindingRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<CreateBindingResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.createBinding(userId, connectionId, createBindingRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.createBinding']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Creates a new connector connection for the user.
         * @summary Create Connection
         * @param {string} userId 
         * @param {CreateConnectionRequest} createConnectionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async createConnection(userId: string, createConnectionRequest: CreateConnectionRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<CreateConnectionResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.createConnection(userId, createConnectionRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.createConnection']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Links provider accounts of a connection to Sverto accounts through a new import session built from their fetched history. The links stay pending, and sync leaves them alone, until the session is applied; deleting the session removes them. Only connections whose accounts link by import (`links_by_import`) import; the others link accounts directly.
         * @summary Import Connection Accounts
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {CreateConnectorImportRequest} createConnectorImportRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async createConnectorImport(userId: string, connectionId: string, createConnectorImportRequest: CreateConnectorImportRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<CreateConnectorImportResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.createConnectorImport(userId, connectionId, createConnectorImportRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.createConnectorImport']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Creates an OAuth authorization session for a connection and returns the provider consent URL.
         * @summary Create OAuth Session
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {CreateOAuthSessionRequest} createOAuthSessionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async createOauthSession(userId: string, connectionId: string, createOAuthSessionRequest: CreateOAuthSessionRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<CreateOAuthSessionResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.createOauthSession(userId, connectionId, createOAuthSessionRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.createOauthSession']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Deletes a binding.
         * @summary Delete Binding
         * @param {string} bindingId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async deleteBinding(bindingId: string, userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.deleteBinding(bindingId, userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.deleteBinding']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Gets a specific binding by ID.
         * @summary Get Binding
         * @param {string} bindingId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getBinding(bindingId: string, userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<ConnectorBinding>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getBinding(bindingId, userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.getBinding']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Reads the resumable sync checkpoint (cursor + last committed sync time) for a binding.
         * @summary Get Sync Checkpoint
         * @param {string} userId 
         * @param {string} bindingId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getSyncCheckpoint(userId: string, bindingId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetSyncCheckpointResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getSyncCheckpoint(userId, bindingId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.getSyncCheckpoint']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Ingests client-supplied raw provider data for a ClientSupplied-mode binding.
         * @summary Ingest Transactions
         * @param {string} userId 
         * @param {string} bindingId 
         * @param {IngestTransactionsRequest} ingestTransactionsRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async ingestTransactions(userId: string, bindingId: string, ingestTransactionsRequest: IngestTransactionsRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<IngestTransactionsResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.ingestTransactions(userId, bindingId, ingestTransactionsRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.ingestTransactions']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Lists banks (ASPSPs) available through a provider for a country. Only the `enablebanking` provider supports bank discovery.
         * @summary List ASPSPs
         * @param {string} userId 
         * @param {string} providerKind Kind of the provider to discover banks for.
         * @param {string} country 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async listAspsps(userId: string, providerKind: string, country: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<ListAspspsResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.listAspsps(userId, providerKind, country, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.listAspsps']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Gets all bindings associated with the user.
         * @summary List Bindings
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async listBindings(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetBindingsResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.listBindings(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.listBindings']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Gets all connector connections associated with the user.
         * @summary List Connections
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async listConnections(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetConnectionsResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.listConnections(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.listConnections']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Lists mapped transactions from the fetched archive for a provider account.
         * @summary List Provider Account Transactions
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {string} providerAccountId External id of the provider account.
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async listProviderAccountTransactions(userId: string, connectionId: string, providerAccountId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<ListProviderAccountTransactionsResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.listProviderAccountTransactions(userId, connectionId, providerAccountId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.listProviderAccountTransactions']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Lists available provider accounts for a connection.
         * @summary List Provider Accounts
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async listProviderAccounts(userId: string, connectionId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<ListProviderAccountsResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.listProviderAccounts(userId, connectionId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.listProviderAccounts']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Revokes a specific connector connection.
         * @summary Revoke Connection
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async revokeConnection(userId: string, connectionId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.revokeConnection(userId, connectionId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.revokeConnection']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Triggers a sync for a binding. Stored mode enqueues a job, transient mode is synchronous.
         * @summary Sync Binding
         * @param {string} userId 
         * @param {string} bindingId 
         * @param {SyncBindingRequest} syncBindingRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async syncBinding(userId: string, bindingId: string, syncBindingRequest: SyncBindingRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<SyncBindingResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.syncBinding(userId, bindingId, syncBindingRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.syncBinding']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Updates a binding\'s write mode and status.
         * @summary Update Binding
         * @param {string} bindingId 
         * @param {string} userId 
         * @param {UpdateBindingRequest} updateBindingRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async updateBinding(bindingId: string, userId: string, updateBindingRequest: UpdateBindingRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<ConnectorBinding>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.updateBinding(bindingId, userId, updateBindingRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ConnectorsApi.updateBinding']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * ConnectorsApi - factory interface
 * @export
 */
export const ConnectorsApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = ConnectorsApiFp(configuration)
    return {
        /**
         * Completes an OAuth session with the provider redirect result. Consent denial is a valid outcome and returns 200 with status `denied` — not an error response.
         * @summary Complete OAuth Session
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {string} sessionId Id of the OAuth session to complete.
         * @param {CompleteOAuthSessionRequest} completeOAuthSessionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        completeOauthSession(userId: string, connectionId: string, sessionId: string, completeOAuthSessionRequest: CompleteOAuthSessionRequest, options?: RawAxiosRequestConfig): AxiosPromise<CompleteOAuthSessionResponse> {
            return localVarFp.completeOauthSession(userId, connectionId, sessionId, completeOAuthSessionRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Creates a new binding between a connection and a provider account, active at once.
         * @summary Create Binding
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {CreateBindingRequest} createBindingRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createBinding(userId: string, connectionId: string, createBindingRequest: CreateBindingRequest, options?: RawAxiosRequestConfig): AxiosPromise<CreateBindingResponse> {
            return localVarFp.createBinding(userId, connectionId, createBindingRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Creates a new connector connection for the user.
         * @summary Create Connection
         * @param {string} userId 
         * @param {CreateConnectionRequest} createConnectionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createConnection(userId: string, createConnectionRequest: CreateConnectionRequest, options?: RawAxiosRequestConfig): AxiosPromise<CreateConnectionResponse> {
            return localVarFp.createConnection(userId, createConnectionRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Links provider accounts of a connection to Sverto accounts through a new import session built from their fetched history. The links stay pending, and sync leaves them alone, until the session is applied; deleting the session removes them. Only connections whose accounts link by import (`links_by_import`) import; the others link accounts directly.
         * @summary Import Connection Accounts
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {CreateConnectorImportRequest} createConnectorImportRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createConnectorImport(userId: string, connectionId: string, createConnectorImportRequest: CreateConnectorImportRequest, options?: RawAxiosRequestConfig): AxiosPromise<CreateConnectorImportResponse> {
            return localVarFp.createConnectorImport(userId, connectionId, createConnectorImportRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Creates an OAuth authorization session for a connection and returns the provider consent URL.
         * @summary Create OAuth Session
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {CreateOAuthSessionRequest} createOAuthSessionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createOauthSession(userId: string, connectionId: string, createOAuthSessionRequest: CreateOAuthSessionRequest, options?: RawAxiosRequestConfig): AxiosPromise<CreateOAuthSessionResponse> {
            return localVarFp.createOauthSession(userId, connectionId, createOAuthSessionRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Deletes a binding.
         * @summary Delete Binding
         * @param {string} bindingId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteBinding(bindingId: string, userId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.deleteBinding(bindingId, userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Gets a specific binding by ID.
         * @summary Get Binding
         * @param {string} bindingId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getBinding(bindingId: string, userId: string, options?: RawAxiosRequestConfig): AxiosPromise<ConnectorBinding> {
            return localVarFp.getBinding(bindingId, userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Reads the resumable sync checkpoint (cursor + last committed sync time) for a binding.
         * @summary Get Sync Checkpoint
         * @param {string} userId 
         * @param {string} bindingId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getSyncCheckpoint(userId: string, bindingId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetSyncCheckpointResponse> {
            return localVarFp.getSyncCheckpoint(userId, bindingId, options).then((request) => request(axios, basePath));
        },
        /**
         * Ingests client-supplied raw provider data for a ClientSupplied-mode binding.
         * @summary Ingest Transactions
         * @param {string} userId 
         * @param {string} bindingId 
         * @param {IngestTransactionsRequest} ingestTransactionsRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        ingestTransactions(userId: string, bindingId: string, ingestTransactionsRequest: IngestTransactionsRequest, options?: RawAxiosRequestConfig): AxiosPromise<IngestTransactionsResponse> {
            return localVarFp.ingestTransactions(userId, bindingId, ingestTransactionsRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Lists banks (ASPSPs) available through a provider for a country. Only the `enablebanking` provider supports bank discovery.
         * @summary List ASPSPs
         * @param {string} userId 
         * @param {string} providerKind Kind of the provider to discover banks for.
         * @param {string} country 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listAspsps(userId: string, providerKind: string, country: string, options?: RawAxiosRequestConfig): AxiosPromise<ListAspspsResponse> {
            return localVarFp.listAspsps(userId, providerKind, country, options).then((request) => request(axios, basePath));
        },
        /**
         * Gets all bindings associated with the user.
         * @summary List Bindings
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listBindings(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetBindingsResponse> {
            return localVarFp.listBindings(userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Gets all connector connections associated with the user.
         * @summary List Connections
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listConnections(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetConnectionsResponse> {
            return localVarFp.listConnections(userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Lists mapped transactions from the fetched archive for a provider account.
         * @summary List Provider Account Transactions
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {string} providerAccountId External id of the provider account.
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listProviderAccountTransactions(userId: string, connectionId: string, providerAccountId: string, options?: RawAxiosRequestConfig): AxiosPromise<ListProviderAccountTransactionsResponse> {
            return localVarFp.listProviderAccountTransactions(userId, connectionId, providerAccountId, options).then((request) => request(axios, basePath));
        },
        /**
         * Lists available provider accounts for a connection.
         * @summary List Provider Accounts
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listProviderAccounts(userId: string, connectionId: string, options?: RawAxiosRequestConfig): AxiosPromise<ListProviderAccountsResponse> {
            return localVarFp.listProviderAccounts(userId, connectionId, options).then((request) => request(axios, basePath));
        },
        /**
         * Revokes a specific connector connection.
         * @summary Revoke Connection
         * @param {string} userId 
         * @param {string} connectionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        revokeConnection(userId: string, connectionId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.revokeConnection(userId, connectionId, options).then((request) => request(axios, basePath));
        },
        /**
         * Triggers a sync for a binding. Stored mode enqueues a job, transient mode is synchronous.
         * @summary Sync Binding
         * @param {string} userId 
         * @param {string} bindingId 
         * @param {SyncBindingRequest} syncBindingRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        syncBinding(userId: string, bindingId: string, syncBindingRequest: SyncBindingRequest, options?: RawAxiosRequestConfig): AxiosPromise<SyncBindingResponse> {
            return localVarFp.syncBinding(userId, bindingId, syncBindingRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Updates a binding\'s write mode and status.
         * @summary Update Binding
         * @param {string} bindingId 
         * @param {string} userId 
         * @param {UpdateBindingRequest} updateBindingRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        updateBinding(bindingId: string, userId: string, updateBindingRequest: UpdateBindingRequest, options?: RawAxiosRequestConfig): AxiosPromise<ConnectorBinding> {
            return localVarFp.updateBinding(bindingId, userId, updateBindingRequest, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * ConnectorsApi - interface
 * @export
 * @interface ConnectorsApi
 */
export interface ConnectorsApiInterface {
    /**
     * Completes an OAuth session with the provider redirect result. Consent denial is a valid outcome and returns 200 with status `denied` — not an error response.
     * @summary Complete OAuth Session
     * @param {string} userId 
     * @param {string} connectionId 
     * @param {string} sessionId Id of the OAuth session to complete.
     * @param {CompleteOAuthSessionRequest} completeOAuthSessionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    completeOauthSession(userId: string, connectionId: string, sessionId: string, completeOAuthSessionRequest: CompleteOAuthSessionRequest, options?: RawAxiosRequestConfig): AxiosPromise<CompleteOAuthSessionResponse>;

    /**
     * Creates a new binding between a connection and a provider account, active at once.
     * @summary Create Binding
     * @param {string} userId 
     * @param {string} connectionId 
     * @param {CreateBindingRequest} createBindingRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    createBinding(userId: string, connectionId: string, createBindingRequest: CreateBindingRequest, options?: RawAxiosRequestConfig): AxiosPromise<CreateBindingResponse>;

    /**
     * Creates a new connector connection for the user.
     * @summary Create Connection
     * @param {string} userId 
     * @param {CreateConnectionRequest} createConnectionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    createConnection(userId: string, createConnectionRequest: CreateConnectionRequest, options?: RawAxiosRequestConfig): AxiosPromise<CreateConnectionResponse>;

    /**
     * Links provider accounts of a connection to Sverto accounts through a new import session built from their fetched history. The links stay pending, and sync leaves them alone, until the session is applied; deleting the session removes them. Only connections whose accounts link by import (`links_by_import`) import; the others link accounts directly.
     * @summary Import Connection Accounts
     * @param {string} userId 
     * @param {string} connectionId 
     * @param {CreateConnectorImportRequest} createConnectorImportRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    createConnectorImport(userId: string, connectionId: string, createConnectorImportRequest: CreateConnectorImportRequest, options?: RawAxiosRequestConfig): AxiosPromise<CreateConnectorImportResponse>;

    /**
     * Creates an OAuth authorization session for a connection and returns the provider consent URL.
     * @summary Create OAuth Session
     * @param {string} userId 
     * @param {string} connectionId 
     * @param {CreateOAuthSessionRequest} createOAuthSessionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    createOauthSession(userId: string, connectionId: string, createOAuthSessionRequest: CreateOAuthSessionRequest, options?: RawAxiosRequestConfig): AxiosPromise<CreateOAuthSessionResponse>;

    /**
     * Deletes a binding.
     * @summary Delete Binding
     * @param {string} bindingId 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    deleteBinding(bindingId: string, userId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Gets a specific binding by ID.
     * @summary Get Binding
     * @param {string} bindingId 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    getBinding(bindingId: string, userId: string, options?: RawAxiosRequestConfig): AxiosPromise<ConnectorBinding>;

    /**
     * Reads the resumable sync checkpoint (cursor + last committed sync time) for a binding.
     * @summary Get Sync Checkpoint
     * @param {string} userId 
     * @param {string} bindingId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    getSyncCheckpoint(userId: string, bindingId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetSyncCheckpointResponse>;

    /**
     * Ingests client-supplied raw provider data for a ClientSupplied-mode binding.
     * @summary Ingest Transactions
     * @param {string} userId 
     * @param {string} bindingId 
     * @param {IngestTransactionsRequest} ingestTransactionsRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    ingestTransactions(userId: string, bindingId: string, ingestTransactionsRequest: IngestTransactionsRequest, options?: RawAxiosRequestConfig): AxiosPromise<IngestTransactionsResponse>;

    /**
     * Lists banks (ASPSPs) available through a provider for a country. Only the `enablebanking` provider supports bank discovery.
     * @summary List ASPSPs
     * @param {string} userId 
     * @param {string} providerKind Kind of the provider to discover banks for.
     * @param {string} country 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    listAspsps(userId: string, providerKind: string, country: string, options?: RawAxiosRequestConfig): AxiosPromise<ListAspspsResponse>;

    /**
     * Gets all bindings associated with the user.
     * @summary List Bindings
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    listBindings(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetBindingsResponse>;

    /**
     * Gets all connector connections associated with the user.
     * @summary List Connections
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    listConnections(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetConnectionsResponse>;

    /**
     * Lists mapped transactions from the fetched archive for a provider account.
     * @summary List Provider Account Transactions
     * @param {string} userId 
     * @param {string} connectionId 
     * @param {string} providerAccountId External id of the provider account.
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    listProviderAccountTransactions(userId: string, connectionId: string, providerAccountId: string, options?: RawAxiosRequestConfig): AxiosPromise<ListProviderAccountTransactionsResponse>;

    /**
     * Lists available provider accounts for a connection.
     * @summary List Provider Accounts
     * @param {string} userId 
     * @param {string} connectionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    listProviderAccounts(userId: string, connectionId: string, options?: RawAxiosRequestConfig): AxiosPromise<ListProviderAccountsResponse>;

    /**
     * Revokes a specific connector connection.
     * @summary Revoke Connection
     * @param {string} userId 
     * @param {string} connectionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    revokeConnection(userId: string, connectionId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Triggers a sync for a binding. Stored mode enqueues a job, transient mode is synchronous.
     * @summary Sync Binding
     * @param {string} userId 
     * @param {string} bindingId 
     * @param {SyncBindingRequest} syncBindingRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    syncBinding(userId: string, bindingId: string, syncBindingRequest: SyncBindingRequest, options?: RawAxiosRequestConfig): AxiosPromise<SyncBindingResponse>;

    /**
     * Updates a binding\'s write mode and status.
     * @summary Update Binding
     * @param {string} bindingId 
     * @param {string} userId 
     * @param {UpdateBindingRequest} updateBindingRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApiInterface
     */
    updateBinding(bindingId: string, userId: string, updateBindingRequest: UpdateBindingRequest, options?: RawAxiosRequestConfig): AxiosPromise<ConnectorBinding>;

}

/**
 * ConnectorsApi - object-oriented interface
 * @export
 * @class ConnectorsApi
 * @extends {BaseAPI}
 */
export class ConnectorsApi extends BaseAPI implements ConnectorsApiInterface {
    /**
     * Completes an OAuth session with the provider redirect result. Consent denial is a valid outcome and returns 200 with status `denied` — not an error response.
     * @summary Complete OAuth Session
     * @param {string} userId 
     * @param {string} connectionId 
     * @param {string} sessionId Id of the OAuth session to complete.
     * @param {CompleteOAuthSessionRequest} completeOAuthSessionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public completeOauthSession(userId: string, connectionId: string, sessionId: string, completeOAuthSessionRequest: CompleteOAuthSessionRequest, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).completeOauthSession(userId, connectionId, sessionId, completeOAuthSessionRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Creates a new binding between a connection and a provider account, active at once.
     * @summary Create Binding
     * @param {string} userId 
     * @param {string} connectionId 
     * @param {CreateBindingRequest} createBindingRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public createBinding(userId: string, connectionId: string, createBindingRequest: CreateBindingRequest, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).createBinding(userId, connectionId, createBindingRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Creates a new connector connection for the user.
     * @summary Create Connection
     * @param {string} userId 
     * @param {CreateConnectionRequest} createConnectionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public createConnection(userId: string, createConnectionRequest: CreateConnectionRequest, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).createConnection(userId, createConnectionRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Links provider accounts of a connection to Sverto accounts through a new import session built from their fetched history. The links stay pending, and sync leaves them alone, until the session is applied; deleting the session removes them. Only connections whose accounts link by import (`links_by_import`) import; the others link accounts directly.
     * @summary Import Connection Accounts
     * @param {string} userId 
     * @param {string} connectionId 
     * @param {CreateConnectorImportRequest} createConnectorImportRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public createConnectorImport(userId: string, connectionId: string, createConnectorImportRequest: CreateConnectorImportRequest, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).createConnectorImport(userId, connectionId, createConnectorImportRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Creates an OAuth authorization session for a connection and returns the provider consent URL.
     * @summary Create OAuth Session
     * @param {string} userId 
     * @param {string} connectionId 
     * @param {CreateOAuthSessionRequest} createOAuthSessionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public createOauthSession(userId: string, connectionId: string, createOAuthSessionRequest: CreateOAuthSessionRequest, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).createOauthSession(userId, connectionId, createOAuthSessionRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Deletes a binding.
     * @summary Delete Binding
     * @param {string} bindingId 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public deleteBinding(bindingId: string, userId: string, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).deleteBinding(bindingId, userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Gets a specific binding by ID.
     * @summary Get Binding
     * @param {string} bindingId 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public getBinding(bindingId: string, userId: string, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).getBinding(bindingId, userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Reads the resumable sync checkpoint (cursor + last committed sync time) for a binding.
     * @summary Get Sync Checkpoint
     * @param {string} userId 
     * @param {string} bindingId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public getSyncCheckpoint(userId: string, bindingId: string, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).getSyncCheckpoint(userId, bindingId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Ingests client-supplied raw provider data for a ClientSupplied-mode binding.
     * @summary Ingest Transactions
     * @param {string} userId 
     * @param {string} bindingId 
     * @param {IngestTransactionsRequest} ingestTransactionsRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public ingestTransactions(userId: string, bindingId: string, ingestTransactionsRequest: IngestTransactionsRequest, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).ingestTransactions(userId, bindingId, ingestTransactionsRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Lists banks (ASPSPs) available through a provider for a country. Only the `enablebanking` provider supports bank discovery.
     * @summary List ASPSPs
     * @param {string} userId 
     * @param {string} providerKind Kind of the provider to discover banks for.
     * @param {string} country 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public listAspsps(userId: string, providerKind: string, country: string, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).listAspsps(userId, providerKind, country, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Gets all bindings associated with the user.
     * @summary List Bindings
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public listBindings(userId: string, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).listBindings(userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Gets all connector connections associated with the user.
     * @summary List Connections
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public listConnections(userId: string, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).listConnections(userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Lists mapped transactions from the fetched archive for a provider account.
     * @summary List Provider Account Transactions
     * @param {string} userId 
     * @param {string} connectionId 
     * @param {string} providerAccountId External id of the provider account.
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public listProviderAccountTransactions(userId: string, connectionId: string, providerAccountId: string, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).listProviderAccountTransactions(userId, connectionId, providerAccountId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Lists available provider accounts for a connection.
     * @summary List Provider Accounts
     * @param {string} userId 
     * @param {string} connectionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public listProviderAccounts(userId: string, connectionId: string, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).listProviderAccounts(userId, connectionId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Revokes a specific connector connection.
     * @summary Revoke Connection
     * @param {string} userId 
     * @param {string} connectionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public revokeConnection(userId: string, connectionId: string, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).revokeConnection(userId, connectionId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Triggers a sync for a binding. Stored mode enqueues a job, transient mode is synchronous.
     * @summary Sync Binding
     * @param {string} userId 
     * @param {string} bindingId 
     * @param {SyncBindingRequest} syncBindingRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public syncBinding(userId: string, bindingId: string, syncBindingRequest: SyncBindingRequest, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).syncBinding(userId, bindingId, syncBindingRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Updates a binding\'s write mode and status.
     * @summary Update Binding
     * @param {string} bindingId 
     * @param {string} userId 
     * @param {UpdateBindingRequest} updateBindingRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ConnectorsApi
     */
    public updateBinding(bindingId: string, userId: string, updateBindingRequest: UpdateBindingRequest, options?: RawAxiosRequestConfig) {
        return ConnectorsApiFp(this.configuration).updateBinding(bindingId, userId, updateBindingRequest, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * ExportsApi - axios parameter creator
 * @export
 */
export const ExportsApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Renders the user\'s entire ledger in the requested format, stores it, and returns the export record.
         * @summary Create Export
         * @param {string} userId 
         * @param {CreateExportRequest} createExportRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createExport: async (userId: string, createExportRequest: CreateExportRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('createExport', 'userId', userId)
            // verify required parameter 'createExportRequest' is not null or undefined
            assertParamExists('createExport', 'createExportRequest', createExportRequest)
            const localVarPath = `/api/users/{user_id}/exports`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(createExportRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Lists the user\'s ledger exports, newest first.
         * @summary Get Exports
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listExports: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('listExports', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/exports`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * ExportsApi - functional programming interface
 * @export
 */
export const ExportsApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = ExportsApiAxiosParamCreator(configuration)
    return {
        /**
         * Renders the user\'s entire ledger in the requested format, stores it, and returns the export record.
         * @summary Create Export
         * @param {string} userId 
         * @param {CreateExportRequest} createExportRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async createExport(userId: string, createExportRequest: CreateExportRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<IdentifiableExport>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.createExport(userId, createExportRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ExportsApi.createExport']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Lists the user\'s ledger exports, newest first.
         * @summary Get Exports
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async listExports(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetExportsResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.listExports(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ExportsApi.listExports']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * ExportsApi - factory interface
 * @export
 */
export const ExportsApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = ExportsApiFp(configuration)
    return {
        /**
         * Renders the user\'s entire ledger in the requested format, stores it, and returns the export record.
         * @summary Create Export
         * @param {string} userId 
         * @param {CreateExportRequest} createExportRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createExport(userId: string, createExportRequest: CreateExportRequest, options?: RawAxiosRequestConfig): AxiosPromise<IdentifiableExport> {
            return localVarFp.createExport(userId, createExportRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Lists the user\'s ledger exports, newest first.
         * @summary Get Exports
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listExports(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetExportsResponse> {
            return localVarFp.listExports(userId, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * ExportsApi - interface
 * @export
 * @interface ExportsApi
 */
export interface ExportsApiInterface {
    /**
     * Renders the user\'s entire ledger in the requested format, stores it, and returns the export record.
     * @summary Create Export
     * @param {string} userId 
     * @param {CreateExportRequest} createExportRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ExportsApiInterface
     */
    createExport(userId: string, createExportRequest: CreateExportRequest, options?: RawAxiosRequestConfig): AxiosPromise<IdentifiableExport>;

    /**
     * Lists the user\'s ledger exports, newest first.
     * @summary Get Exports
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ExportsApiInterface
     */
    listExports(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetExportsResponse>;

}

/**
 * ExportsApi - object-oriented interface
 * @export
 * @class ExportsApi
 * @extends {BaseAPI}
 */
export class ExportsApi extends BaseAPI implements ExportsApiInterface {
    /**
     * Renders the user\'s entire ledger in the requested format, stores it, and returns the export record.
     * @summary Create Export
     * @param {string} userId 
     * @param {CreateExportRequest} createExportRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ExportsApi
     */
    public createExport(userId: string, createExportRequest: CreateExportRequest, options?: RawAxiosRequestConfig) {
        return ExportsApiFp(this.configuration).createExport(userId, createExportRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Lists the user\'s ledger exports, newest first.
     * @summary Get Exports
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ExportsApi
     */
    public listExports(userId: string, options?: RawAxiosRequestConfig) {
        return ExportsApiFp(this.configuration).listExports(userId, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * FilesApi - axios parameter creator
 * @export
 */
export const FilesApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Transitions file to processing and triggers background verification.
         * @summary Confirm File Upload
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        confirmFile: async (userId: string, fileId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('confirmFile', 'userId', userId)
            // verify required parameter 'fileId' is not null or undefined
            assertParamExists('confirmFile', 'fileId', fileId)
            const localVarPath = `/api/users/{user_id}/files/{file_id}/confirm`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"file_id"}}`, encodeURIComponent(String(fileId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Creates a new file record and returns a presigned upload URL.
         * @summary Create File
         * @param {string} userId 
         * @param {CreateFileRequest} createFileRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createFile: async (userId: string, createFileRequest: CreateFileRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('createFile', 'userId', userId)
            // verify required parameter 'createFileRequest' is not null or undefined
            assertParamExists('createFile', 'createFileRequest', createFileRequest)
            const localVarPath = `/api/users/{user_id}/files`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(createFileRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Deletes a file record and associated storage objects.
         * @summary Delete File
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteFile: async (userId: string, fileId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('deleteFile', 'userId', userId)
            // verify required parameter 'fileId' is not null or undefined
            assertParamExists('deleteFile', 'fileId', fileId)
            const localVarPath = `/api/users/{user_id}/files/{file_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"file_id"}}`, encodeURIComponent(String(fileId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Retrieves a single file record.
         * @summary Get File
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getFile: async (userId: string, fileId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getFile', 'userId', userId)
            // verify required parameter 'fileId' is not null or undefined
            assertParamExists('getFile', 'fileId', fileId)
            const localVarPath = `/api/users/{user_id}/files/{file_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"file_id"}}`, encodeURIComponent(String(fileId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Returns a signed URL for the file thumbnail.
         * @summary Get File Thumbnail URL
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getFileThumbnail: async (userId: string, fileId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getFileThumbnail', 'userId', userId)
            // verify required parameter 'fileId' is not null or undefined
            assertParamExists('getFileThumbnail', 'fileId', fileId)
            const localVarPath = `/api/users/{user_id}/files/{file_id}/thumbnail`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"file_id"}}`, encodeURIComponent(String(fileId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Returns a signed download URL for the file.
         * @summary Get File Download URL
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getFileUrl: async (userId: string, fileId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getFileUrl', 'userId', userId)
            // verify required parameter 'fileId' is not null or undefined
            assertParamExists('getFileUrl', 'fileId', fileId)
            const localVarPath = `/api/users/{user_id}/files/{file_id}/url`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"file_id"}}`, encodeURIComponent(String(fileId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * FilesApi - functional programming interface
 * @export
 */
export const FilesApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = FilesApiAxiosParamCreator(configuration)
    return {
        /**
         * Transitions file to processing and triggers background verification.
         * @summary Confirm File Upload
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async confirmFile(userId: string, fileId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<ConfirmFileResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.confirmFile(userId, fileId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['FilesApi.confirmFile']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Creates a new file record and returns a presigned upload URL.
         * @summary Create File
         * @param {string} userId 
         * @param {CreateFileRequest} createFileRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async createFile(userId: string, createFileRequest: CreateFileRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<CreateFileResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.createFile(userId, createFileRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['FilesApi.createFile']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Deletes a file record and associated storage objects.
         * @summary Delete File
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async deleteFile(userId: string, fileId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.deleteFile(userId, fileId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['FilesApi.deleteFile']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Retrieves a single file record.
         * @summary Get File
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getFile(userId: string, fileId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetFileResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getFile(userId, fileId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['FilesApi.getFile']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Returns a signed URL for the file thumbnail.
         * @summary Get File Thumbnail URL
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getFileThumbnail(userId: string, fileId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<FileUrlResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getFileThumbnail(userId, fileId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['FilesApi.getFileThumbnail']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Returns a signed download URL for the file.
         * @summary Get File Download URL
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getFileUrl(userId: string, fileId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<FileUrlResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getFileUrl(userId, fileId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['FilesApi.getFileUrl']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * FilesApi - factory interface
 * @export
 */
export const FilesApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = FilesApiFp(configuration)
    return {
        /**
         * Transitions file to processing and triggers background verification.
         * @summary Confirm File Upload
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        confirmFile(userId: string, fileId: string, options?: RawAxiosRequestConfig): AxiosPromise<ConfirmFileResponse> {
            return localVarFp.confirmFile(userId, fileId, options).then((request) => request(axios, basePath));
        },
        /**
         * Creates a new file record and returns a presigned upload URL.
         * @summary Create File
         * @param {string} userId 
         * @param {CreateFileRequest} createFileRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createFile(userId: string, createFileRequest: CreateFileRequest, options?: RawAxiosRequestConfig): AxiosPromise<CreateFileResponse> {
            return localVarFp.createFile(userId, createFileRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Deletes a file record and associated storage objects.
         * @summary Delete File
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteFile(userId: string, fileId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.deleteFile(userId, fileId, options).then((request) => request(axios, basePath));
        },
        /**
         * Retrieves a single file record.
         * @summary Get File
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getFile(userId: string, fileId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetFileResponse> {
            return localVarFp.getFile(userId, fileId, options).then((request) => request(axios, basePath));
        },
        /**
         * Returns a signed URL for the file thumbnail.
         * @summary Get File Thumbnail URL
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getFileThumbnail(userId: string, fileId: string, options?: RawAxiosRequestConfig): AxiosPromise<FileUrlResponse> {
            return localVarFp.getFileThumbnail(userId, fileId, options).then((request) => request(axios, basePath));
        },
        /**
         * Returns a signed download URL for the file.
         * @summary Get File Download URL
         * @param {string} userId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getFileUrl(userId: string, fileId: string, options?: RawAxiosRequestConfig): AxiosPromise<FileUrlResponse> {
            return localVarFp.getFileUrl(userId, fileId, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * FilesApi - interface
 * @export
 * @interface FilesApi
 */
export interface FilesApiInterface {
    /**
     * Transitions file to processing and triggers background verification.
     * @summary Confirm File Upload
     * @param {string} userId 
     * @param {string} fileId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof FilesApiInterface
     */
    confirmFile(userId: string, fileId: string, options?: RawAxiosRequestConfig): AxiosPromise<ConfirmFileResponse>;

    /**
     * Creates a new file record and returns a presigned upload URL.
     * @summary Create File
     * @param {string} userId 
     * @param {CreateFileRequest} createFileRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof FilesApiInterface
     */
    createFile(userId: string, createFileRequest: CreateFileRequest, options?: RawAxiosRequestConfig): AxiosPromise<CreateFileResponse>;

    /**
     * Deletes a file record and associated storage objects.
     * @summary Delete File
     * @param {string} userId 
     * @param {string} fileId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof FilesApiInterface
     */
    deleteFile(userId: string, fileId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Retrieves a single file record.
     * @summary Get File
     * @param {string} userId 
     * @param {string} fileId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof FilesApiInterface
     */
    getFile(userId: string, fileId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetFileResponse>;

    /**
     * Returns a signed URL for the file thumbnail.
     * @summary Get File Thumbnail URL
     * @param {string} userId 
     * @param {string} fileId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof FilesApiInterface
     */
    getFileThumbnail(userId: string, fileId: string, options?: RawAxiosRequestConfig): AxiosPromise<FileUrlResponse>;

    /**
     * Returns a signed download URL for the file.
     * @summary Get File Download URL
     * @param {string} userId 
     * @param {string} fileId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof FilesApiInterface
     */
    getFileUrl(userId: string, fileId: string, options?: RawAxiosRequestConfig): AxiosPromise<FileUrlResponse>;

}

/**
 * FilesApi - object-oriented interface
 * @export
 * @class FilesApi
 * @extends {BaseAPI}
 */
export class FilesApi extends BaseAPI implements FilesApiInterface {
    /**
     * Transitions file to processing and triggers background verification.
     * @summary Confirm File Upload
     * @param {string} userId 
     * @param {string} fileId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof FilesApi
     */
    public confirmFile(userId: string, fileId: string, options?: RawAxiosRequestConfig) {
        return FilesApiFp(this.configuration).confirmFile(userId, fileId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Creates a new file record and returns a presigned upload URL.
     * @summary Create File
     * @param {string} userId 
     * @param {CreateFileRequest} createFileRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof FilesApi
     */
    public createFile(userId: string, createFileRequest: CreateFileRequest, options?: RawAxiosRequestConfig) {
        return FilesApiFp(this.configuration).createFile(userId, createFileRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Deletes a file record and associated storage objects.
     * @summary Delete File
     * @param {string} userId 
     * @param {string} fileId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof FilesApi
     */
    public deleteFile(userId: string, fileId: string, options?: RawAxiosRequestConfig) {
        return FilesApiFp(this.configuration).deleteFile(userId, fileId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Retrieves a single file record.
     * @summary Get File
     * @param {string} userId 
     * @param {string} fileId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof FilesApi
     */
    public getFile(userId: string, fileId: string, options?: RawAxiosRequestConfig) {
        return FilesApiFp(this.configuration).getFile(userId, fileId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Returns a signed URL for the file thumbnail.
     * @summary Get File Thumbnail URL
     * @param {string} userId 
     * @param {string} fileId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof FilesApi
     */
    public getFileThumbnail(userId: string, fileId: string, options?: RawAxiosRequestConfig) {
        return FilesApiFp(this.configuration).getFileThumbnail(userId, fileId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Returns a signed download URL for the file.
     * @summary Get File Download URL
     * @param {string} userId 
     * @param {string} fileId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof FilesApi
     */
    public getFileUrl(userId: string, fileId: string, options?: RawAxiosRequestConfig) {
        return FilesApiFp(this.configuration).getFileUrl(userId, fileId, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * HeldTransactionsApi - axios parameter creator
 * @export
 */
export const HeldTransactionsApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Settles a held bank row. `same` records it on one of its candidates: a candidate that is a single entry in the same account and asset takes the bank\'s amount and date and keeps its description and category; any other candidate is left as it is. `different` adds the bank row to the ledger as a transaction of its own. Either way the row is no longer held. A candidate that already has another row of the same bank account can\'t take this one.
         * @summary Decide Held Transaction
         * @param {string} userId 
         * @param {string} heldTransactionId Id of the held bank row.
         * @param {DecideHeldTransactionRequest} decideHeldTransactionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        decideHeldTransaction: async (userId: string, heldTransactionId: string, decideHeldTransactionRequest: DecideHeldTransactionRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('decideHeldTransaction', 'userId', userId)
            // verify required parameter 'heldTransactionId' is not null or undefined
            assertParamExists('decideHeldTransaction', 'heldTransactionId', heldTransactionId)
            // verify required parameter 'decideHeldTransactionRequest' is not null or undefined
            assertParamExists('decideHeldTransaction', 'decideHeldTransactionRequest', decideHeldTransactionRequest)
            const localVarPath = `/api/users/{user_id}/held-transactions/{held_transaction_id}/decision`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"held_transaction_id"}}`, encodeURIComponent(String(heldTransactionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(decideHeldTransactionRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Lists the bank rows a sync kept out of the ledger because they may already be recorded, newest first, each with the ledger transactions it may be (best match first). Held rows count in no balance until they are decided.
         * @summary List Held Transactions
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listHeldTransactions: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('listHeldTransactions', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/held-transactions`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * HeldTransactionsApi - functional programming interface
 * @export
 */
export const HeldTransactionsApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = HeldTransactionsApiAxiosParamCreator(configuration)
    return {
        /**
         * Settles a held bank row. `same` records it on one of its candidates: a candidate that is a single entry in the same account and asset takes the bank\'s amount and date and keeps its description and category; any other candidate is left as it is. `different` adds the bank row to the ledger as a transaction of its own. Either way the row is no longer held. A candidate that already has another row of the same bank account can\'t take this one.
         * @summary Decide Held Transaction
         * @param {string} userId 
         * @param {string} heldTransactionId Id of the held bank row.
         * @param {DecideHeldTransactionRequest} decideHeldTransactionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async decideHeldTransaction(userId: string, heldTransactionId: string, decideHeldTransactionRequest: DecideHeldTransactionRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.decideHeldTransaction(userId, heldTransactionId, decideHeldTransactionRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['HeldTransactionsApi.decideHeldTransaction']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Lists the bank rows a sync kept out of the ledger because they may already be recorded, newest first, each with the ledger transactions it may be (best match first). Held rows count in no balance until they are decided.
         * @summary List Held Transactions
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async listHeldTransactions(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetHeldTransactionsResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.listHeldTransactions(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['HeldTransactionsApi.listHeldTransactions']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * HeldTransactionsApi - factory interface
 * @export
 */
export const HeldTransactionsApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = HeldTransactionsApiFp(configuration)
    return {
        /**
         * Settles a held bank row. `same` records it on one of its candidates: a candidate that is a single entry in the same account and asset takes the bank\'s amount and date and keeps its description and category; any other candidate is left as it is. `different` adds the bank row to the ledger as a transaction of its own. Either way the row is no longer held. A candidate that already has another row of the same bank account can\'t take this one.
         * @summary Decide Held Transaction
         * @param {string} userId 
         * @param {string} heldTransactionId Id of the held bank row.
         * @param {DecideHeldTransactionRequest} decideHeldTransactionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        decideHeldTransaction(userId: string, heldTransactionId: string, decideHeldTransactionRequest: DecideHeldTransactionRequest, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.decideHeldTransaction(userId, heldTransactionId, decideHeldTransactionRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Lists the bank rows a sync kept out of the ledger because they may already be recorded, newest first, each with the ledger transactions it may be (best match first). Held rows count in no balance until they are decided.
         * @summary List Held Transactions
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listHeldTransactions(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetHeldTransactionsResponse> {
            return localVarFp.listHeldTransactions(userId, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * HeldTransactionsApi - interface
 * @export
 * @interface HeldTransactionsApi
 */
export interface HeldTransactionsApiInterface {
    /**
     * Settles a held bank row. `same` records it on one of its candidates: a candidate that is a single entry in the same account and asset takes the bank\'s amount and date and keeps its description and category; any other candidate is left as it is. `different` adds the bank row to the ledger as a transaction of its own. Either way the row is no longer held. A candidate that already has another row of the same bank account can\'t take this one.
     * @summary Decide Held Transaction
     * @param {string} userId 
     * @param {string} heldTransactionId Id of the held bank row.
     * @param {DecideHeldTransactionRequest} decideHeldTransactionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof HeldTransactionsApiInterface
     */
    decideHeldTransaction(userId: string, heldTransactionId: string, decideHeldTransactionRequest: DecideHeldTransactionRequest, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Lists the bank rows a sync kept out of the ledger because they may already be recorded, newest first, each with the ledger transactions it may be (best match first). Held rows count in no balance until they are decided.
     * @summary List Held Transactions
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof HeldTransactionsApiInterface
     */
    listHeldTransactions(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetHeldTransactionsResponse>;

}

/**
 * HeldTransactionsApi - object-oriented interface
 * @export
 * @class HeldTransactionsApi
 * @extends {BaseAPI}
 */
export class HeldTransactionsApi extends BaseAPI implements HeldTransactionsApiInterface {
    /**
     * Settles a held bank row. `same` records it on one of its candidates: a candidate that is a single entry in the same account and asset takes the bank\'s amount and date and keeps its description and category; any other candidate is left as it is. `different` adds the bank row to the ledger as a transaction of its own. Either way the row is no longer held. A candidate that already has another row of the same bank account can\'t take this one.
     * @summary Decide Held Transaction
     * @param {string} userId 
     * @param {string} heldTransactionId Id of the held bank row.
     * @param {DecideHeldTransactionRequest} decideHeldTransactionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof HeldTransactionsApi
     */
    public decideHeldTransaction(userId: string, heldTransactionId: string, decideHeldTransactionRequest: DecideHeldTransactionRequest, options?: RawAxiosRequestConfig) {
        return HeldTransactionsApiFp(this.configuration).decideHeldTransaction(userId, heldTransactionId, decideHeldTransactionRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Lists the bank rows a sync kept out of the ledger because they may already be recorded, newest first, each with the ledger transactions it may be (best match first). Held rows count in no balance until they are decided.
     * @summary List Held Transactions
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof HeldTransactionsApi
     */
    public listHeldTransactions(userId: string, options?: RawAxiosRequestConfig) {
        return HeldTransactionsApiFp(this.configuration).listHeldTransactions(userId, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * ImportsApi - axios parameter creator
 * @export
 */
export const ImportsApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Records the user\'s answer to an open ask. Asks are worked out from the session on every read, so the next read reflects the answer. The answer is tagged by the ask\'s `kind`, which must match the ask. An ask can be answered once, except two that belong to the balance checks: `no_checkpoint`, where entering a balance again replaces the one entered before (its key is in the checks\' `entered`), and `not_on_statement`, where `delete` marks a ledger transaction the statement doesn\'t list for deletion on apply and `keep` takes that back (its key is on the checks\' `unlisted`).
         * @summary Answer Ask
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {string} askKey Deterministic key of the ask being answered.
         * @param {ImportAnswer} importAnswer 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        answerAsk: async (userId: string, importSessionId: string, askKey: string, importAnswer: ImportAnswer, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('answerAsk', 'userId', userId)
            // verify required parameter 'importSessionId' is not null or undefined
            assertParamExists('answerAsk', 'importSessionId', importSessionId)
            // verify required parameter 'askKey' is not null or undefined
            assertParamExists('answerAsk', 'askKey', askKey)
            // verify required parameter 'importAnswer' is not null or undefined
            assertParamExists('answerAsk', 'importAnswer', importAnswer)
            const localVarPath = `/api/users/{user_id}/import-sessions/{import_session_id}/asks/{ask_key}/answer`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"import_session_id"}}`, encodeURIComponent(String(importSessionId)))
                .replace(`{${"ask_key"}}`, encodeURIComponent(String(askKey)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(importAnswer, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Writes the reviewed proposal to the ledger in one transaction: new transactions, corrections, deletions, and a source record for every statement movement. The request carries the `fingerprint` from the items the user reviewed; a proposal that changed since is refused. Afterwards the session is completed and read-only.
         * @summary Apply Import Session
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {ApplyImportSessionRequest} applyImportSessionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        applyImportSession: async (userId: string, importSessionId: string, applyImportSessionRequest: ApplyImportSessionRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('applyImportSession', 'userId', userId)
            // verify required parameter 'importSessionId' is not null or undefined
            assertParamExists('applyImportSession', 'importSessionId', importSessionId)
            // verify required parameter 'applyImportSessionRequest' is not null or undefined
            assertParamExists('applyImportSession', 'applyImportSessionRequest', applyImportSessionRequest)
            const localVarPath = `/api/users/{user_id}/import-sessions/{import_session_id}/apply`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"import_session_id"}}`, encodeURIComponent(String(importSessionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(applyImportSessionRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Attaches previously uploaded files to the import session and starts parsing them. Returns the attached files with their initial parse state. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
         * @summary Attach Files
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {AttachImportFilesRequest} attachImportFilesRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        attachFiles: async (userId: string, importSessionId: string, attachImportFilesRequest: AttachImportFilesRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('attachFiles', 'userId', userId)
            // verify required parameter 'importSessionId' is not null or undefined
            assertParamExists('attachFiles', 'importSessionId', importSessionId)
            // verify required parameter 'attachImportFilesRequest' is not null or undefined
            assertParamExists('attachFiles', 'attachImportFilesRequest', attachImportFilesRequest)
            const localVarPath = `/api/users/{user_id}/import-sessions/{import_session_id}/files`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"import_session_id"}}`, encodeURIComponent(String(importSessionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(attachImportFilesRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Creates a new, empty import session. Accounts are bound later, as the attached material is interpreted. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
         * @summary Create Import Session
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createImportSession: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('createImportSession', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/import-sessions`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Deletes an import session together with its attached import state.
         * @summary Delete Import Session
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteImportSession: async (userId: string, importSessionId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('deleteImportSession', 'userId', userId)
            // verify required parameter 'importSessionId' is not null or undefined
            assertParamExists('deleteImportSession', 'importSessionId', importSessionId)
            const localVarPath = `/api/users/{user_id}/import-sessions/{import_session_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"import_session_id"}}`, encodeURIComponent(String(importSessionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Removes a file from the import session along with everything extracted from it. Safe during parsing: a parse that finishes later finds the file detached and drops its result.
         * @summary Detach File
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        detachFile: async (userId: string, importSessionId: string, fileId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('detachFile', 'userId', userId)
            // verify required parameter 'importSessionId' is not null or undefined
            assertParamExists('detachFile', 'importSessionId', importSessionId)
            // verify required parameter 'fileId' is not null or undefined
            assertParamExists('detachFile', 'fileId', fileId)
            const localVarPath = `/api/users/{user_id}/import-sessions/{import_session_id}/files/{file_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"import_session_id"}}`, encodeURIComponent(String(importSessionId)))
                .replace(`{${"file_id"}}`, encodeURIComponent(String(fileId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Gets a single import session with its sources, open asks and verb counts.
         * @summary Get Import Session
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getImportSession: async (userId: string, importSessionId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getImportSession', 'userId', userId)
            // verify required parameter 'importSessionId' is not null or undefined
            assertParamExists('getImportSession', 'importSessionId', importSessionId)
            const localVarPath = `/api/users/{user_id}/import-sessions/{import_session_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"import_session_id"}}`, encodeURIComponent(String(importSessionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Lists the files attached to the import session with their parse state.
         * @summary List Import Session Files
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listFiles: async (userId: string, importSessionId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('listFiles', 'userId', userId)
            // verify required parameter 'importSessionId' is not null or undefined
            assertParamExists('listFiles', 'importSessionId', importSessionId)
            const localVarPath = `/api/users/{user_id}/import-sessions/{import_session_id}/files`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"import_session_id"}}`, encodeURIComponent(String(importSessionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Lists all import sessions of the user.
         * @summary List Import Sessions
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listImportSessions: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('listImportSessions', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/import-sessions`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Lists the session\'s import proposal: the ledger transactions derived from its parsed lines, merged with the stored decisions (verbs, pins, targets), and the line groups that could not become a transaction, in date and document order. `ready` is false until the session\'s lines are classified, including after a failed classification; the list is then empty. Rows blocked on unresolved references are in the pending list instead.
         * @summary List Staged Items
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listItems: async (userId: string, importSessionId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('listItems', 'userId', userId)
            // verify required parameter 'importSessionId' is not null or undefined
            assertParamExists('listItems', 'importSessionId', importSessionId)
            const localVarPath = `/api/users/{user_id}/import-sessions/{import_session_id}/items`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"import_session_id"}}`, encodeURIComponent(String(importSessionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Lists parsed rows that cannot be staged yet because an asset, account, or interpretation they depend on is unresolved. Each row names the asks blocking it; answering those moves the rows to the staged list.
         * @summary List Pending Items
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listPending: async (userId: string, importSessionId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('listPending', 'userId', userId)
            // verify required parameter 'importSessionId' is not null or undefined
            assertParamExists('listPending', 'importSessionId', importSessionId)
            const localVarPath = `/api/users/{user_id}/import-sessions/{import_session_id}/pending`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"import_session_id"}}`, encodeURIComponent(String(importSessionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Reads a file again with its dates in the given order. Only for a file whose dates all read both day-first and month-first with nothing in it settling which (its `date_order` is set): the file is parsed again, so its rows get new ids and pins on them are dropped. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
         * @summary Read Import File Dates
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {string} fileId 
         * @param {ReadImportFileDatesRequest} readImportFileDatesRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        readFileDates: async (userId: string, importSessionId: string, fileId: string, readImportFileDatesRequest: ReadImportFileDatesRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('readFileDates', 'userId', userId)
            // verify required parameter 'importSessionId' is not null or undefined
            assertParamExists('readFileDates', 'importSessionId', importSessionId)
            // verify required parameter 'fileId' is not null or undefined
            assertParamExists('readFileDates', 'fileId', fileId)
            // verify required parameter 'readImportFileDatesRequest' is not null or undefined
            assertParamExists('readFileDates', 'readImportFileDatesRequest', readImportFileDatesRequest)
            const localVarPath = `/api/users/{user_id}/import-sessions/{import_session_id}/files/{file_id}/date-order`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"import_session_id"}}`, encodeURIComponent(String(importSessionId)))
                .replace(`{${"file_id"}}`, encodeURIComponent(String(fileId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(readImportFileDatesRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Classifies the session\'s lines again after the last classification failed. Refused with 403 while the user has AI features turned off and the session has files: the import reads and categorizes them with AI. A session of bank accounts alone is classified without AI, its lines left uncategorized.
         * @summary Retry Import Classification
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        retryClassification: async (userId: string, importSessionId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('retryClassification', 'userId', userId)
            // verify required parameter 'importSessionId' is not null or undefined
            assertParamExists('retryClassification', 'importSessionId', importSessionId)
            const localVarPath = `/api/users/{user_id}/import-sessions/{import_session_id}/classification/retry`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"import_session_id"}}`, encodeURIComponent(String(importSessionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Re-enqueues a failed file for parsing. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
         * @summary Retry Import File
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        retryFile: async (userId: string, importSessionId: string, fileId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('retryFile', 'userId', userId)
            // verify required parameter 'importSessionId' is not null or undefined
            assertParamExists('retryFile', 'importSessionId', importSessionId)
            // verify required parameter 'fileId' is not null or undefined
            assertParamExists('retryFile', 'fileId', fileId)
            const localVarPath = `/api/users/{user_id}/import-sessions/{import_session_id}/files/{file_id}/retry`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"import_session_id"}}`, encodeURIComponent(String(importSessionId)))
                .replace(`{${"file_id"}}`, encodeURIComponent(String(fileId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Pins the given staged rows to `skip` or `add`, or releases them back to the engine\'s derivation with `auto`. Pinned rows are excluded from re-derivation. `apart` takes `joined_transfer` rows and pins each of the two rows it was joined from to `add`. `skip` with the id of a candidate that has `parts` says those ledger transactions together are the row\'s payment: apply groups them, and `auto` takes the answer back.
         * @summary Set Items Verb
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {SetImportItemsVerbRequest} setImportItemsVerbRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        setItemsVerb: async (userId: string, importSessionId: string, setImportItemsVerbRequest: SetImportItemsVerbRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('setItemsVerb', 'userId', userId)
            // verify required parameter 'importSessionId' is not null or undefined
            assertParamExists('setItemsVerb', 'importSessionId', importSessionId)
            // verify required parameter 'setImportItemsVerbRequest' is not null or undefined
            assertParamExists('setItemsVerb', 'setImportItemsVerbRequest', setImportItemsVerbRequest)
            const localVarPath = `/api/users/{user_id}/import-sessions/{import_session_id}/items/verb`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"import_session_id"}}`, encodeURIComponent(String(importSessionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(setImportItemsVerbRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * ImportsApi - functional programming interface
 * @export
 */
export const ImportsApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = ImportsApiAxiosParamCreator(configuration)
    return {
        /**
         * Records the user\'s answer to an open ask. Asks are worked out from the session on every read, so the next read reflects the answer. The answer is tagged by the ask\'s `kind`, which must match the ask. An ask can be answered once, except two that belong to the balance checks: `no_checkpoint`, where entering a balance again replaces the one entered before (its key is in the checks\' `entered`), and `not_on_statement`, where `delete` marks a ledger transaction the statement doesn\'t list for deletion on apply and `keep` takes that back (its key is on the checks\' `unlisted`).
         * @summary Answer Ask
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {string} askKey Deterministic key of the ask being answered.
         * @param {ImportAnswer} importAnswer 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async answerAsk(userId: string, importSessionId: string, askKey: string, importAnswer: ImportAnswer, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.answerAsk(userId, importSessionId, askKey, importAnswer, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.answerAsk']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Writes the reviewed proposal to the ledger in one transaction: new transactions, corrections, deletions, and a source record for every statement movement. The request carries the `fingerprint` from the items the user reviewed; a proposal that changed since is refused. Afterwards the session is completed and read-only.
         * @summary Apply Import Session
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {ApplyImportSessionRequest} applyImportSessionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async applyImportSession(userId: string, importSessionId: string, applyImportSessionRequest: ApplyImportSessionRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.applyImportSession(userId, importSessionId, applyImportSessionRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.applyImportSession']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Attaches previously uploaded files to the import session and starts parsing them. Returns the attached files with their initial parse state. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
         * @summary Attach Files
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {AttachImportFilesRequest} attachImportFilesRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async attachFiles(userId: string, importSessionId: string, attachImportFilesRequest: AttachImportFilesRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<Array<IdentifiableImportFile>>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.attachFiles(userId, importSessionId, attachImportFilesRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.attachFiles']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Creates a new, empty import session. Accounts are bound later, as the attached material is interpreted. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
         * @summary Create Import Session
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async createImportSession(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<IdentifiableImportSessionResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.createImportSession(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.createImportSession']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Deletes an import session together with its attached import state.
         * @summary Delete Import Session
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async deleteImportSession(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.deleteImportSession(userId, importSessionId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.deleteImportSession']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Removes a file from the import session along with everything extracted from it. Safe during parsing: a parse that finishes later finds the file detached and drops its result.
         * @summary Detach File
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async detachFile(userId: string, importSessionId: string, fileId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.detachFile(userId, importSessionId, fileId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.detachFile']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Gets a single import session with its sources, open asks and verb counts.
         * @summary Get Import Session
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getImportSession(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<ImportSessionDetailResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getImportSession(userId, importSessionId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.getImportSession']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Lists the files attached to the import session with their parse state.
         * @summary List Import Session Files
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async listFiles(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<Array<IdentifiableImportFile>>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.listFiles(userId, importSessionId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.listFiles']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Lists all import sessions of the user.
         * @summary List Import Sessions
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async listImportSessions(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<Array<IdentifiableImportSessionResponse>>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.listImportSessions(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.listImportSessions']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Lists the session\'s import proposal: the ledger transactions derived from its parsed lines, merged with the stored decisions (verbs, pins, targets), and the line groups that could not become a transaction, in date and document order. `ready` is false until the session\'s lines are classified, including after a failed classification; the list is then empty. Rows blocked on unresolved references are in the pending list instead.
         * @summary List Staged Items
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async listItems(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<ImportItemsResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.listItems(userId, importSessionId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.listItems']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Lists parsed rows that cannot be staged yet because an asset, account, or interpretation they depend on is unresolved. Each row names the asks blocking it; answering those moves the rows to the staged list.
         * @summary List Pending Items
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async listPending(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<Array<IdentifiableImportPendingTransaction>>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.listPending(userId, importSessionId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.listPending']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Reads a file again with its dates in the given order. Only for a file whose dates all read both day-first and month-first with nothing in it settling which (its `date_order` is set): the file is parsed again, so its rows get new ids and pins on them are dropped. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
         * @summary Read Import File Dates
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {string} fileId 
         * @param {ReadImportFileDatesRequest} readImportFileDatesRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async readFileDates(userId: string, importSessionId: string, fileId: string, readImportFileDatesRequest: ReadImportFileDatesRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.readFileDates(userId, importSessionId, fileId, readImportFileDatesRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.readFileDates']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Classifies the session\'s lines again after the last classification failed. Refused with 403 while the user has AI features turned off and the session has files: the import reads and categorizes them with AI. A session of bank accounts alone is classified without AI, its lines left uncategorized.
         * @summary Retry Import Classification
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async retryClassification(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.retryClassification(userId, importSessionId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.retryClassification']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Re-enqueues a failed file for parsing. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
         * @summary Retry Import File
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async retryFile(userId: string, importSessionId: string, fileId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.retryFile(userId, importSessionId, fileId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.retryFile']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Pins the given staged rows to `skip` or `add`, or releases them back to the engine\'s derivation with `auto`. Pinned rows are excluded from re-derivation. `apart` takes `joined_transfer` rows and pins each of the two rows it was joined from to `add`. `skip` with the id of a candidate that has `parts` says those ledger transactions together are the row\'s payment: apply groups them, and `auto` takes the answer back.
         * @summary Set Items Verb
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {SetImportItemsVerbRequest} setImportItemsVerbRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async setItemsVerb(userId: string, importSessionId: string, setImportItemsVerbRequest: SetImportItemsVerbRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.setItemsVerb(userId, importSessionId, setImportItemsVerbRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['ImportsApi.setItemsVerb']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * ImportsApi - factory interface
 * @export
 */
export const ImportsApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = ImportsApiFp(configuration)
    return {
        /**
         * Records the user\'s answer to an open ask. Asks are worked out from the session on every read, so the next read reflects the answer. The answer is tagged by the ask\'s `kind`, which must match the ask. An ask can be answered once, except two that belong to the balance checks: `no_checkpoint`, where entering a balance again replaces the one entered before (its key is in the checks\' `entered`), and `not_on_statement`, where `delete` marks a ledger transaction the statement doesn\'t list for deletion on apply and `keep` takes that back (its key is on the checks\' `unlisted`).
         * @summary Answer Ask
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {string} askKey Deterministic key of the ask being answered.
         * @param {ImportAnswer} importAnswer 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        answerAsk(userId: string, importSessionId: string, askKey: string, importAnswer: ImportAnswer, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.answerAsk(userId, importSessionId, askKey, importAnswer, options).then((request) => request(axios, basePath));
        },
        /**
         * Writes the reviewed proposal to the ledger in one transaction: new transactions, corrections, deletions, and a source record for every statement movement. The request carries the `fingerprint` from the items the user reviewed; a proposal that changed since is refused. Afterwards the session is completed and read-only.
         * @summary Apply Import Session
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {ApplyImportSessionRequest} applyImportSessionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        applyImportSession(userId: string, importSessionId: string, applyImportSessionRequest: ApplyImportSessionRequest, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.applyImportSession(userId, importSessionId, applyImportSessionRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Attaches previously uploaded files to the import session and starts parsing them. Returns the attached files with their initial parse state. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
         * @summary Attach Files
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {AttachImportFilesRequest} attachImportFilesRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        attachFiles(userId: string, importSessionId: string, attachImportFilesRequest: AttachImportFilesRequest, options?: RawAxiosRequestConfig): AxiosPromise<Array<IdentifiableImportFile>> {
            return localVarFp.attachFiles(userId, importSessionId, attachImportFilesRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Creates a new, empty import session. Accounts are bound later, as the attached material is interpreted. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
         * @summary Create Import Session
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createImportSession(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<IdentifiableImportSessionResponse> {
            return localVarFp.createImportSession(userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Deletes an import session together with its attached import state.
         * @summary Delete Import Session
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteImportSession(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.deleteImportSession(userId, importSessionId, options).then((request) => request(axios, basePath));
        },
        /**
         * Removes a file from the import session along with everything extracted from it. Safe during parsing: a parse that finishes later finds the file detached and drops its result.
         * @summary Detach File
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        detachFile(userId: string, importSessionId: string, fileId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.detachFile(userId, importSessionId, fileId, options).then((request) => request(axios, basePath));
        },
        /**
         * Gets a single import session with its sources, open asks and verb counts.
         * @summary Get Import Session
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getImportSession(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): AxiosPromise<ImportSessionDetailResponse> {
            return localVarFp.getImportSession(userId, importSessionId, options).then((request) => request(axios, basePath));
        },
        /**
         * Lists the files attached to the import session with their parse state.
         * @summary List Import Session Files
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listFiles(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): AxiosPromise<Array<IdentifiableImportFile>> {
            return localVarFp.listFiles(userId, importSessionId, options).then((request) => request(axios, basePath));
        },
        /**
         * Lists all import sessions of the user.
         * @summary List Import Sessions
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listImportSessions(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<Array<IdentifiableImportSessionResponse>> {
            return localVarFp.listImportSessions(userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Lists the session\'s import proposal: the ledger transactions derived from its parsed lines, merged with the stored decisions (verbs, pins, targets), and the line groups that could not become a transaction, in date and document order. `ready` is false until the session\'s lines are classified, including after a failed classification; the list is then empty. Rows blocked on unresolved references are in the pending list instead.
         * @summary List Staged Items
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listItems(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): AxiosPromise<ImportItemsResponse> {
            return localVarFp.listItems(userId, importSessionId, options).then((request) => request(axios, basePath));
        },
        /**
         * Lists parsed rows that cannot be staged yet because an asset, account, or interpretation they depend on is unresolved. Each row names the asks blocking it; answering those moves the rows to the staged list.
         * @summary List Pending Items
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        listPending(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): AxiosPromise<Array<IdentifiableImportPendingTransaction>> {
            return localVarFp.listPending(userId, importSessionId, options).then((request) => request(axios, basePath));
        },
        /**
         * Reads a file again with its dates in the given order. Only for a file whose dates all read both day-first and month-first with nothing in it settling which (its `date_order` is set): the file is parsed again, so its rows get new ids and pins on them are dropped. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
         * @summary Read Import File Dates
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {string} fileId 
         * @param {ReadImportFileDatesRequest} readImportFileDatesRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        readFileDates(userId: string, importSessionId: string, fileId: string, readImportFileDatesRequest: ReadImportFileDatesRequest, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.readFileDates(userId, importSessionId, fileId, readImportFileDatesRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Classifies the session\'s lines again after the last classification failed. Refused with 403 while the user has AI features turned off and the session has files: the import reads and categorizes them with AI. A session of bank accounts alone is classified without AI, its lines left uncategorized.
         * @summary Retry Import Classification
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        retryClassification(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.retryClassification(userId, importSessionId, options).then((request) => request(axios, basePath));
        },
        /**
         * Re-enqueues a failed file for parsing. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
         * @summary Retry Import File
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {string} fileId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        retryFile(userId: string, importSessionId: string, fileId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.retryFile(userId, importSessionId, fileId, options).then((request) => request(axios, basePath));
        },
        /**
         * Pins the given staged rows to `skip` or `add`, or releases them back to the engine\'s derivation with `auto`. Pinned rows are excluded from re-derivation. `apart` takes `joined_transfer` rows and pins each of the two rows it was joined from to `add`. `skip` with the id of a candidate that has `parts` says those ledger transactions together are the row\'s payment: apply groups them, and `auto` takes the answer back.
         * @summary Set Items Verb
         * @param {string} userId 
         * @param {string} importSessionId 
         * @param {SetImportItemsVerbRequest} setImportItemsVerbRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        setItemsVerb(userId: string, importSessionId: string, setImportItemsVerbRequest: SetImportItemsVerbRequest, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.setItemsVerb(userId, importSessionId, setImportItemsVerbRequest, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * ImportsApi - interface
 * @export
 * @interface ImportsApi
 */
export interface ImportsApiInterface {
    /**
     * Records the user\'s answer to an open ask. Asks are worked out from the session on every read, so the next read reflects the answer. The answer is tagged by the ask\'s `kind`, which must match the ask. An ask can be answered once, except two that belong to the balance checks: `no_checkpoint`, where entering a balance again replaces the one entered before (its key is in the checks\' `entered`), and `not_on_statement`, where `delete` marks a ledger transaction the statement doesn\'t list for deletion on apply and `keep` takes that back (its key is on the checks\' `unlisted`).
     * @summary Answer Ask
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {string} askKey Deterministic key of the ask being answered.
     * @param {ImportAnswer} importAnswer 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    answerAsk(userId: string, importSessionId: string, askKey: string, importAnswer: ImportAnswer, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Writes the reviewed proposal to the ledger in one transaction: new transactions, corrections, deletions, and a source record for every statement movement. The request carries the `fingerprint` from the items the user reviewed; a proposal that changed since is refused. Afterwards the session is completed and read-only.
     * @summary Apply Import Session
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {ApplyImportSessionRequest} applyImportSessionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    applyImportSession(userId: string, importSessionId: string, applyImportSessionRequest: ApplyImportSessionRequest, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Attaches previously uploaded files to the import session and starts parsing them. Returns the attached files with their initial parse state. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
     * @summary Attach Files
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {AttachImportFilesRequest} attachImportFilesRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    attachFiles(userId: string, importSessionId: string, attachImportFilesRequest: AttachImportFilesRequest, options?: RawAxiosRequestConfig): AxiosPromise<Array<IdentifiableImportFile>>;

    /**
     * Creates a new, empty import session. Accounts are bound later, as the attached material is interpreted. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
     * @summary Create Import Session
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    createImportSession(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<IdentifiableImportSessionResponse>;

    /**
     * Deletes an import session together with its attached import state.
     * @summary Delete Import Session
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    deleteImportSession(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Removes a file from the import session along with everything extracted from it. Safe during parsing: a parse that finishes later finds the file detached and drops its result.
     * @summary Detach File
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {string} fileId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    detachFile(userId: string, importSessionId: string, fileId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Gets a single import session with its sources, open asks and verb counts.
     * @summary Get Import Session
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    getImportSession(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): AxiosPromise<ImportSessionDetailResponse>;

    /**
     * Lists the files attached to the import session with their parse state.
     * @summary List Import Session Files
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    listFiles(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): AxiosPromise<Array<IdentifiableImportFile>>;

    /**
     * Lists all import sessions of the user.
     * @summary List Import Sessions
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    listImportSessions(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<Array<IdentifiableImportSessionResponse>>;

    /**
     * Lists the session\'s import proposal: the ledger transactions derived from its parsed lines, merged with the stored decisions (verbs, pins, targets), and the line groups that could not become a transaction, in date and document order. `ready` is false until the session\'s lines are classified, including after a failed classification; the list is then empty. Rows blocked on unresolved references are in the pending list instead.
     * @summary List Staged Items
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    listItems(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): AxiosPromise<ImportItemsResponse>;

    /**
     * Lists parsed rows that cannot be staged yet because an asset, account, or interpretation they depend on is unresolved. Each row names the asks blocking it; answering those moves the rows to the staged list.
     * @summary List Pending Items
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    listPending(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): AxiosPromise<Array<IdentifiableImportPendingTransaction>>;

    /**
     * Reads a file again with its dates in the given order. Only for a file whose dates all read both day-first and month-first with nothing in it settling which (its `date_order` is set): the file is parsed again, so its rows get new ids and pins on them are dropped. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
     * @summary Read Import File Dates
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {string} fileId 
     * @param {ReadImportFileDatesRequest} readImportFileDatesRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    readFileDates(userId: string, importSessionId: string, fileId: string, readImportFileDatesRequest: ReadImportFileDatesRequest, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Classifies the session\'s lines again after the last classification failed. Refused with 403 while the user has AI features turned off and the session has files: the import reads and categorizes them with AI. A session of bank accounts alone is classified without AI, its lines left uncategorized.
     * @summary Retry Import Classification
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    retryClassification(userId: string, importSessionId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Re-enqueues a failed file for parsing. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
     * @summary Retry Import File
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {string} fileId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    retryFile(userId: string, importSessionId: string, fileId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Pins the given staged rows to `skip` or `add`, or releases them back to the engine\'s derivation with `auto`. Pinned rows are excluded from re-derivation. `apart` takes `joined_transfer` rows and pins each of the two rows it was joined from to `add`. `skip` with the id of a candidate that has `parts` says those ledger transactions together are the row\'s payment: apply groups them, and `auto` takes the answer back.
     * @summary Set Items Verb
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {SetImportItemsVerbRequest} setImportItemsVerbRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApiInterface
     */
    setItemsVerb(userId: string, importSessionId: string, setImportItemsVerbRequest: SetImportItemsVerbRequest, options?: RawAxiosRequestConfig): AxiosPromise<void>;

}

/**
 * ImportsApi - object-oriented interface
 * @export
 * @class ImportsApi
 * @extends {BaseAPI}
 */
export class ImportsApi extends BaseAPI implements ImportsApiInterface {
    /**
     * Records the user\'s answer to an open ask. Asks are worked out from the session on every read, so the next read reflects the answer. The answer is tagged by the ask\'s `kind`, which must match the ask. An ask can be answered once, except two that belong to the balance checks: `no_checkpoint`, where entering a balance again replaces the one entered before (its key is in the checks\' `entered`), and `not_on_statement`, where `delete` marks a ledger transaction the statement doesn\'t list for deletion on apply and `keep` takes that back (its key is on the checks\' `unlisted`).
     * @summary Answer Ask
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {string} askKey Deterministic key of the ask being answered.
     * @param {ImportAnswer} importAnswer 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public answerAsk(userId: string, importSessionId: string, askKey: string, importAnswer: ImportAnswer, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).answerAsk(userId, importSessionId, askKey, importAnswer, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Writes the reviewed proposal to the ledger in one transaction: new transactions, corrections, deletions, and a source record for every statement movement. The request carries the `fingerprint` from the items the user reviewed; a proposal that changed since is refused. Afterwards the session is completed and read-only.
     * @summary Apply Import Session
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {ApplyImportSessionRequest} applyImportSessionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public applyImportSession(userId: string, importSessionId: string, applyImportSessionRequest: ApplyImportSessionRequest, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).applyImportSession(userId, importSessionId, applyImportSessionRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Attaches previously uploaded files to the import session and starts parsing them. Returns the attached files with their initial parse state. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
     * @summary Attach Files
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {AttachImportFilesRequest} attachImportFilesRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public attachFiles(userId: string, importSessionId: string, attachImportFilesRequest: AttachImportFilesRequest, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).attachFiles(userId, importSessionId, attachImportFilesRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Creates a new, empty import session. Accounts are bound later, as the attached material is interpreted. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
     * @summary Create Import Session
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public createImportSession(userId: string, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).createImportSession(userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Deletes an import session together with its attached import state.
     * @summary Delete Import Session
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public deleteImportSession(userId: string, importSessionId: string, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).deleteImportSession(userId, importSessionId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Removes a file from the import session along with everything extracted from it. Safe during parsing: a parse that finishes later finds the file detached and drops its result.
     * @summary Detach File
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {string} fileId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public detachFile(userId: string, importSessionId: string, fileId: string, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).detachFile(userId, importSessionId, fileId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Gets a single import session with its sources, open asks and verb counts.
     * @summary Get Import Session
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public getImportSession(userId: string, importSessionId: string, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).getImportSession(userId, importSessionId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Lists the files attached to the import session with their parse state.
     * @summary List Import Session Files
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public listFiles(userId: string, importSessionId: string, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).listFiles(userId, importSessionId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Lists all import sessions of the user.
     * @summary List Import Sessions
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public listImportSessions(userId: string, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).listImportSessions(userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Lists the session\'s import proposal: the ledger transactions derived from its parsed lines, merged with the stored decisions (verbs, pins, targets), and the line groups that could not become a transaction, in date and document order. `ready` is false until the session\'s lines are classified, including after a failed classification; the list is then empty. Rows blocked on unresolved references are in the pending list instead.
     * @summary List Staged Items
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public listItems(userId: string, importSessionId: string, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).listItems(userId, importSessionId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Lists parsed rows that cannot be staged yet because an asset, account, or interpretation they depend on is unresolved. Each row names the asks blocking it; answering those moves the rows to the staged list.
     * @summary List Pending Items
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public listPending(userId: string, importSessionId: string, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).listPending(userId, importSessionId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Reads a file again with its dates in the given order. Only for a file whose dates all read both day-first and month-first with nothing in it settling which (its `date_order` is set): the file is parsed again, so its rows get new ids and pins on them are dropped. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
     * @summary Read Import File Dates
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {string} fileId 
     * @param {ReadImportFileDatesRequest} readImportFileDatesRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public readFileDates(userId: string, importSessionId: string, fileId: string, readImportFileDatesRequest: ReadImportFileDatesRequest, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).readFileDates(userId, importSessionId, fileId, readImportFileDatesRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Classifies the session\'s lines again after the last classification failed. Refused with 403 while the user has AI features turned off and the session has files: the import reads and categorizes them with AI. A session of bank accounts alone is classified without AI, its lines left uncategorized.
     * @summary Retry Import Classification
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public retryClassification(userId: string, importSessionId: string, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).retryClassification(userId, importSessionId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Re-enqueues a failed file for parsing. Refused with 403 while the user has AI features turned off: the import reads and categorizes with AI.
     * @summary Retry Import File
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {string} fileId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public retryFile(userId: string, importSessionId: string, fileId: string, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).retryFile(userId, importSessionId, fileId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Pins the given staged rows to `skip` or `add`, or releases them back to the engine\'s derivation with `auto`. Pinned rows are excluded from re-derivation. `apart` takes `joined_transfer` rows and pins each of the two rows it was joined from to `add`. `skip` with the id of a candidate that has `parts` says those ledger transactions together are the row\'s payment: apply groups them, and `auto` takes the answer back.
     * @summary Set Items Verb
     * @param {string} userId 
     * @param {string} importSessionId 
     * @param {SetImportItemsVerbRequest} setImportItemsVerbRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof ImportsApi
     */
    public setItemsVerb(userId: string, importSessionId: string, setImportItemsVerbRequest: SetImportItemsVerbRequest, options?: RawAxiosRequestConfig) {
        return ImportsApiFp(this.configuration).setItemsVerb(userId, importSessionId, setImportItemsVerbRequest, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * IndividualTransactionsApi - axios parameter creator
 * @export
 */
export const IndividualTransactionsApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Adds a new individual transaction.
         * @summary Add new
         * @param {string} userId 
         * @param {AddIndividualTransactionRequest} addIndividualTransactionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        addIndividualTransaction: async (userId: string, addIndividualTransactionRequest: AddIndividualTransactionRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('addIndividualTransaction', 'userId', userId)
            // verify required parameter 'addIndividualTransactionRequest' is not null or undefined
            assertParamExists('addIndividualTransaction', 'addIndividualTransactionRequest', addIndividualTransactionRequest)
            const localVarPath = `/api/users/{user_id}/transactions/individual`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(addIndividualTransactionRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Retrieves a list of all individual transactions
         * @summary Get all
         * @param {string} userId 
         * @param {number} [limit] 
         * @param {string} [cursor] 
         * @param {number} [start] 
         * @param {number} [count] 
         * @param {string} [query] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getIndividualTransactions: async (userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getIndividualTransactions', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/transactions/individual`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (limit !== undefined) {
                localVarQueryParameter['limit'] = limit;
            }

            if (cursor !== undefined) {
                localVarQueryParameter['cursor'] = cursor;
            }

            if (start !== undefined) {
                localVarQueryParameter['start'] = start;
            }

            if (count !== undefined) {
                localVarQueryParameter['count'] = count;
            }

            if (query !== undefined) {
                localVarQueryParameter['query'] = query;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Retrieves a single transaction by specified id
         * @summary Get Single
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getSingle: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getSingle', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/transactions/individual/{transaction_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Performs an update of an individual transaction. If the transaction provided is not individual, it will be moved to individual and removed from other group.
         * @summary Update existing
         * @param {string} userId 
         * @param {string} transactionId 
         * @param {UpdateTransactionRequest} updateTransactionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        updateAnExistingIndividualTransaction: async (userId: string, transactionId: string, updateTransactionRequest: UpdateTransactionRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('updateAnExistingIndividualTransaction', 'userId', userId)
            // verify required parameter 'transactionId' is not null or undefined
            assertParamExists('updateAnExistingIndividualTransaction', 'transactionId', transactionId)
            // verify required parameter 'updateTransactionRequest' is not null or undefined
            assertParamExists('updateAnExistingIndividualTransaction', 'updateTransactionRequest', updateTransactionRequest)
            const localVarPath = `/api/users/{user_id}/transactions/individual/{transaction_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"transaction_id"}}`, encodeURIComponent(String(transactionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(updateTransactionRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * IndividualTransactionsApi - functional programming interface
 * @export
 */
export const IndividualTransactionsApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = IndividualTransactionsApiAxiosParamCreator(configuration)
    return {
        /**
         * Adds a new individual transaction.
         * @summary Add new
         * @param {string} userId 
         * @param {AddIndividualTransactionRequest} addIndividualTransactionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async addIndividualTransaction(userId: string, addIndividualTransactionRequest: AddIndividualTransactionRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AddIndividualTransactionResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.addIndividualTransaction(userId, addIndividualTransactionRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['IndividualTransactionsApi.addIndividualTransaction']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Retrieves a list of all individual transactions
         * @summary Get all
         * @param {string} userId 
         * @param {number} [limit] 
         * @param {string} [cursor] 
         * @param {number} [start] 
         * @param {number} [count] 
         * @param {string} [query] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getIndividualTransactions(userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<IndividualTransactionsPage>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getIndividualTransactions(userId, limit, cursor, start, count, query, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['IndividualTransactionsApi.getIndividualTransactions']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Retrieves a single transaction by specified id
         * @summary Get Single
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getSingle(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetIndividualTransaction>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getSingle(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['IndividualTransactionsApi.getSingle']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Performs an update of an individual transaction. If the transaction provided is not individual, it will be moved to individual and removed from other group.
         * @summary Update existing
         * @param {string} userId 
         * @param {string} transactionId 
         * @param {UpdateTransactionRequest} updateTransactionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async updateAnExistingIndividualTransaction(userId: string, transactionId: string, updateTransactionRequest: UpdateTransactionRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<UpdateTransactionResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.updateAnExistingIndividualTransaction(userId, transactionId, updateTransactionRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['IndividualTransactionsApi.updateAnExistingIndividualTransaction']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * IndividualTransactionsApi - factory interface
 * @export
 */
export const IndividualTransactionsApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = IndividualTransactionsApiFp(configuration)
    return {
        /**
         * Adds a new individual transaction.
         * @summary Add new
         * @param {string} userId 
         * @param {AddIndividualTransactionRequest} addIndividualTransactionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        addIndividualTransaction(userId: string, addIndividualTransactionRequest: AddIndividualTransactionRequest, options?: RawAxiosRequestConfig): AxiosPromise<AddIndividualTransactionResponse> {
            return localVarFp.addIndividualTransaction(userId, addIndividualTransactionRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Retrieves a list of all individual transactions
         * @summary Get all
         * @param {string} userId 
         * @param {number} [limit] 
         * @param {string} [cursor] 
         * @param {number} [start] 
         * @param {number} [count] 
         * @param {string} [query] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getIndividualTransactions(userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, options?: RawAxiosRequestConfig): AxiosPromise<IndividualTransactionsPage> {
            return localVarFp.getIndividualTransactions(userId, limit, cursor, start, count, query, options).then((request) => request(axios, basePath));
        },
        /**
         * Retrieves a single transaction by specified id
         * @summary Get Single
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getSingle(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetIndividualTransaction> {
            return localVarFp.getSingle(userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Performs an update of an individual transaction. If the transaction provided is not individual, it will be moved to individual and removed from other group.
         * @summary Update existing
         * @param {string} userId 
         * @param {string} transactionId 
         * @param {UpdateTransactionRequest} updateTransactionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        updateAnExistingIndividualTransaction(userId: string, transactionId: string, updateTransactionRequest: UpdateTransactionRequest, options?: RawAxiosRequestConfig): AxiosPromise<UpdateTransactionResponse> {
            return localVarFp.updateAnExistingIndividualTransaction(userId, transactionId, updateTransactionRequest, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * IndividualTransactionsApi - interface
 * @export
 * @interface IndividualTransactionsApi
 */
export interface IndividualTransactionsApiInterface {
    /**
     * Adds a new individual transaction.
     * @summary Add new
     * @param {string} userId 
     * @param {AddIndividualTransactionRequest} addIndividualTransactionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof IndividualTransactionsApiInterface
     */
    addIndividualTransaction(userId: string, addIndividualTransactionRequest: AddIndividualTransactionRequest, options?: RawAxiosRequestConfig): AxiosPromise<AddIndividualTransactionResponse>;

    /**
     * Retrieves a list of all individual transactions
     * @summary Get all
     * @param {string} userId 
     * @param {number} [limit] 
     * @param {string} [cursor] 
     * @param {number} [start] 
     * @param {number} [count] 
     * @param {string} [query] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof IndividualTransactionsApiInterface
     */
    getIndividualTransactions(userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, options?: RawAxiosRequestConfig): AxiosPromise<IndividualTransactionsPage>;

    /**
     * Retrieves a single transaction by specified id
     * @summary Get Single
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof IndividualTransactionsApiInterface
     */
    getSingle(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetIndividualTransaction>;

    /**
     * Performs an update of an individual transaction. If the transaction provided is not individual, it will be moved to individual and removed from other group.
     * @summary Update existing
     * @param {string} userId 
     * @param {string} transactionId 
     * @param {UpdateTransactionRequest} updateTransactionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof IndividualTransactionsApiInterface
     */
    updateAnExistingIndividualTransaction(userId: string, transactionId: string, updateTransactionRequest: UpdateTransactionRequest, options?: RawAxiosRequestConfig): AxiosPromise<UpdateTransactionResponse>;

}

/**
 * IndividualTransactionsApi - object-oriented interface
 * @export
 * @class IndividualTransactionsApi
 * @extends {BaseAPI}
 */
export class IndividualTransactionsApi extends BaseAPI implements IndividualTransactionsApiInterface {
    /**
     * Adds a new individual transaction.
     * @summary Add new
     * @param {string} userId 
     * @param {AddIndividualTransactionRequest} addIndividualTransactionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof IndividualTransactionsApi
     */
    public addIndividualTransaction(userId: string, addIndividualTransactionRequest: AddIndividualTransactionRequest, options?: RawAxiosRequestConfig) {
        return IndividualTransactionsApiFp(this.configuration).addIndividualTransaction(userId, addIndividualTransactionRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Retrieves a list of all individual transactions
     * @summary Get all
     * @param {string} userId 
     * @param {number} [limit] 
     * @param {string} [cursor] 
     * @param {number} [start] 
     * @param {number} [count] 
     * @param {string} [query] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof IndividualTransactionsApi
     */
    public getIndividualTransactions(userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, options?: RawAxiosRequestConfig) {
        return IndividualTransactionsApiFp(this.configuration).getIndividualTransactions(userId, limit, cursor, start, count, query, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Retrieves a single transaction by specified id
     * @summary Get Single
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof IndividualTransactionsApi
     */
    public getSingle(userId: string, options?: RawAxiosRequestConfig) {
        return IndividualTransactionsApiFp(this.configuration).getSingle(userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Performs an update of an individual transaction. If the transaction provided is not individual, it will be moved to individual and removed from other group.
     * @summary Update existing
     * @param {string} userId 
     * @param {string} transactionId 
     * @param {UpdateTransactionRequest} updateTransactionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof IndividualTransactionsApi
     */
    public updateAnExistingIndividualTransaction(userId: string, transactionId: string, updateTransactionRequest: UpdateTransactionRequest, options?: RawAxiosRequestConfig) {
        return IndividualTransactionsApiFp(this.configuration).updateAnExistingIndividualTransaction(userId, transactionId, updateTransactionRequest, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * PortfolioApi - axios parameter creator
 * @export
 */
export const PortfolioApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Returns a list of assets that user holds and their current value.
         * @summary Get Holdings
         * @param {string} userId 
         * @param {number} [defaultAssetId] 
         * @param {boolean} [includeZeroBalances] Also return assets an account has held before and now holds none of. Off by default
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getHoldings: async (userId: string, defaultAssetId?: number, includeZeroBalances?: boolean, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getHoldings', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/portfolio/holdings`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (defaultAssetId !== undefined) {
                localVarQueryParameter['default_asset_id'] = defaultAssetId;
            }

            if (includeZeroBalances !== undefined) {
                localVarQueryParameter['include_zero_balances'] = includeZeroBalances;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Returns a list of net worth of an user at specific points in time, depending on the range provided.
         * @summary Get Net Worth History
         * @param {string} userId 
         * @param {string} [range] 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getNetworthHistory: async (userId: string, range?: string, defaultAssetId?: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getNetworthHistory', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/portfolio/history`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (range !== undefined) {
                localVarQueryParameter['range'] = range;
            }

            if (defaultAssetId !== undefined) {
                localVarQueryParameter['default_asset_id'] = defaultAssetId;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Returns the value of one asset held across all accounts at specific points in time, depending on the range provided.
         * @summary Get Portfolio Asset History
         * @param {string} userId 
         * @param {number} assetId 
         * @param {string} [range] 
         * @param {number} [defaultAssetId] 
         * @param {boolean} [excludeLiabilities] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getPortfolioAssetHistory: async (userId: string, assetId: number, range?: string, defaultAssetId?: number, excludeLiabilities?: boolean, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getPortfolioAssetHistory', 'userId', userId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('getPortfolioAssetHistory', 'assetId', assetId)
            const localVarPath = `/api/users/{user_id}/portfolio/assets/{asset_id}/history`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (range !== undefined) {
                localVarQueryParameter['range'] = range;
            }

            if (defaultAssetId !== undefined) {
                localVarQueryParameter['default_asset_id'] = defaultAssetId;
            }

            if (excludeLiabilities !== undefined) {
                localVarQueryParameter['exclude_liabilities'] = excludeLiabilities;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Returns portfolio overview scoped to a specific asset across all accounts.
         * @summary Get Portfolio Asset Overview
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getPortfolioAssetOverview: async (userId: string, assetId: number, defaultAssetId?: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getPortfolioAssetOverview', 'userId', userId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('getPortfolioAssetOverview', 'assetId', assetId)
            const localVarPath = `/api/users/{user_id}/portfolio/assets/{asset_id}/overview`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (defaultAssetId !== undefined) {
                localVarQueryParameter['default_asset_id'] = defaultAssetId;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Retunrs information about the entire portfolio and statistics such as gains/losses
         * @summary Get Portfolio Overview
         * @param {string} userId 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getPortfolioOverview: async (userId: string, defaultAssetId?: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getPortfolioOverview', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/portfolio/overview`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (defaultAssetId !== undefined) {
                localVarQueryParameter['default_asset_id'] = defaultAssetId;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * PortfolioApi - functional programming interface
 * @export
 */
export const PortfolioApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = PortfolioApiAxiosParamCreator(configuration)
    return {
        /**
         * Returns a list of assets that user holds and their current value.
         * @summary Get Holdings
         * @param {string} userId 
         * @param {number} [defaultAssetId] 
         * @param {boolean} [includeZeroBalances] Also return assets an account has held before and now holds none of. Off by default
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getHoldings(userId: string, defaultAssetId?: number, includeZeroBalances?: boolean, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetHoldingsResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getHoldings(userId, defaultAssetId, includeZeroBalances, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['PortfolioApi.getHoldings']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Returns a list of net worth of an user at specific points in time, depending on the range provided.
         * @summary Get Net Worth History
         * @param {string} userId 
         * @param {string} [range] 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getNetworthHistory(userId: string, range?: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetNetWorthHistoryResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getNetworthHistory(userId, range, defaultAssetId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['PortfolioApi.getNetworthHistory']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Returns the value of one asset held across all accounts at specific points in time, depending on the range provided.
         * @summary Get Portfolio Asset History
         * @param {string} userId 
         * @param {number} assetId 
         * @param {string} [range] 
         * @param {number} [defaultAssetId] 
         * @param {boolean} [excludeLiabilities] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getPortfolioAssetHistory(userId: string, assetId: number, range?: string, defaultAssetId?: number, excludeLiabilities?: boolean, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetNetWorthHistoryResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getPortfolioAssetHistory(userId, assetId, range, defaultAssetId, excludeLiabilities, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['PortfolioApi.getPortfolioAssetHistory']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Returns portfolio overview scoped to a specific asset across all accounts.
         * @summary Get Portfolio Asset Overview
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getPortfolioAssetOverview(userId: string, assetId: number, defaultAssetId?: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetPortfolioOverview>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getPortfolioAssetOverview(userId, assetId, defaultAssetId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['PortfolioApi.getPortfolioAssetOverview']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Retunrs information about the entire portfolio and statistics such as gains/losses
         * @summary Get Portfolio Overview
         * @param {string} userId 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getPortfolioOverview(userId: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetPortfolioOverview>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getPortfolioOverview(userId, defaultAssetId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['PortfolioApi.getPortfolioOverview']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * PortfolioApi - factory interface
 * @export
 */
export const PortfolioApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = PortfolioApiFp(configuration)
    return {
        /**
         * Returns a list of assets that user holds and their current value.
         * @summary Get Holdings
         * @param {string} userId 
         * @param {number} [defaultAssetId] 
         * @param {boolean} [includeZeroBalances] Also return assets an account has held before and now holds none of. Off by default
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getHoldings(userId: string, defaultAssetId?: number, includeZeroBalances?: boolean, options?: RawAxiosRequestConfig): AxiosPromise<GetHoldingsResponse> {
            return localVarFp.getHoldings(userId, defaultAssetId, includeZeroBalances, options).then((request) => request(axios, basePath));
        },
        /**
         * Returns a list of net worth of an user at specific points in time, depending on the range provided.
         * @summary Get Net Worth History
         * @param {string} userId 
         * @param {string} [range] 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getNetworthHistory(userId: string, range?: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): AxiosPromise<GetNetWorthHistoryResponse> {
            return localVarFp.getNetworthHistory(userId, range, defaultAssetId, options).then((request) => request(axios, basePath));
        },
        /**
         * Returns the value of one asset held across all accounts at specific points in time, depending on the range provided.
         * @summary Get Portfolio Asset History
         * @param {string} userId 
         * @param {number} assetId 
         * @param {string} [range] 
         * @param {number} [defaultAssetId] 
         * @param {boolean} [excludeLiabilities] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getPortfolioAssetHistory(userId: string, assetId: number, range?: string, defaultAssetId?: number, excludeLiabilities?: boolean, options?: RawAxiosRequestConfig): AxiosPromise<GetNetWorthHistoryResponse> {
            return localVarFp.getPortfolioAssetHistory(userId, assetId, range, defaultAssetId, excludeLiabilities, options).then((request) => request(axios, basePath));
        },
        /**
         * Returns portfolio overview scoped to a specific asset across all accounts.
         * @summary Get Portfolio Asset Overview
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getPortfolioAssetOverview(userId: string, assetId: number, defaultAssetId?: number, options?: RawAxiosRequestConfig): AxiosPromise<GetPortfolioOverview> {
            return localVarFp.getPortfolioAssetOverview(userId, assetId, defaultAssetId, options).then((request) => request(axios, basePath));
        },
        /**
         * Retunrs information about the entire portfolio and statistics such as gains/losses
         * @summary Get Portfolio Overview
         * @param {string} userId 
         * @param {number} [defaultAssetId] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getPortfolioOverview(userId: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): AxiosPromise<GetPortfolioOverview> {
            return localVarFp.getPortfolioOverview(userId, defaultAssetId, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * PortfolioApi - interface
 * @export
 * @interface PortfolioApi
 */
export interface PortfolioApiInterface {
    /**
     * Returns a list of assets that user holds and their current value.
     * @summary Get Holdings
     * @param {string} userId 
     * @param {number} [defaultAssetId] 
     * @param {boolean} [includeZeroBalances] Also return assets an account has held before and now holds none of. Off by default
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PortfolioApiInterface
     */
    getHoldings(userId: string, defaultAssetId?: number, includeZeroBalances?: boolean, options?: RawAxiosRequestConfig): AxiosPromise<GetHoldingsResponse>;

    /**
     * Returns a list of net worth of an user at specific points in time, depending on the range provided.
     * @summary Get Net Worth History
     * @param {string} userId 
     * @param {string} [range] 
     * @param {number} [defaultAssetId] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PortfolioApiInterface
     */
    getNetworthHistory(userId: string, range?: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): AxiosPromise<GetNetWorthHistoryResponse>;

    /**
     * Returns the value of one asset held across all accounts at specific points in time, depending on the range provided.
     * @summary Get Portfolio Asset History
     * @param {string} userId 
     * @param {number} assetId 
     * @param {string} [range] 
     * @param {number} [defaultAssetId] 
     * @param {boolean} [excludeLiabilities] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PortfolioApiInterface
     */
    getPortfolioAssetHistory(userId: string, assetId: number, range?: string, defaultAssetId?: number, excludeLiabilities?: boolean, options?: RawAxiosRequestConfig): AxiosPromise<GetNetWorthHistoryResponse>;

    /**
     * Returns portfolio overview scoped to a specific asset across all accounts.
     * @summary Get Portfolio Asset Overview
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} [defaultAssetId] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PortfolioApiInterface
     */
    getPortfolioAssetOverview(userId: string, assetId: number, defaultAssetId?: number, options?: RawAxiosRequestConfig): AxiosPromise<GetPortfolioOverview>;

    /**
     * Retunrs information about the entire portfolio and statistics such as gains/losses
     * @summary Get Portfolio Overview
     * @param {string} userId 
     * @param {number} [defaultAssetId] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PortfolioApiInterface
     */
    getPortfolioOverview(userId: string, defaultAssetId?: number, options?: RawAxiosRequestConfig): AxiosPromise<GetPortfolioOverview>;

}

/**
 * PortfolioApi - object-oriented interface
 * @export
 * @class PortfolioApi
 * @extends {BaseAPI}
 */
export class PortfolioApi extends BaseAPI implements PortfolioApiInterface {
    /**
     * Returns a list of assets that user holds and their current value.
     * @summary Get Holdings
     * @param {string} userId 
     * @param {number} [defaultAssetId] 
     * @param {boolean} [includeZeroBalances] Also return assets an account has held before and now holds none of. Off by default
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PortfolioApi
     */
    public getHoldings(userId: string, defaultAssetId?: number, includeZeroBalances?: boolean, options?: RawAxiosRequestConfig) {
        return PortfolioApiFp(this.configuration).getHoldings(userId, defaultAssetId, includeZeroBalances, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Returns a list of net worth of an user at specific points in time, depending on the range provided.
     * @summary Get Net Worth History
     * @param {string} userId 
     * @param {string} [range] 
     * @param {number} [defaultAssetId] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PortfolioApi
     */
    public getNetworthHistory(userId: string, range?: string, defaultAssetId?: number, options?: RawAxiosRequestConfig) {
        return PortfolioApiFp(this.configuration).getNetworthHistory(userId, range, defaultAssetId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Returns the value of one asset held across all accounts at specific points in time, depending on the range provided.
     * @summary Get Portfolio Asset History
     * @param {string} userId 
     * @param {number} assetId 
     * @param {string} [range] 
     * @param {number} [defaultAssetId] 
     * @param {boolean} [excludeLiabilities] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PortfolioApi
     */
    public getPortfolioAssetHistory(userId: string, assetId: number, range?: string, defaultAssetId?: number, excludeLiabilities?: boolean, options?: RawAxiosRequestConfig) {
        return PortfolioApiFp(this.configuration).getPortfolioAssetHistory(userId, assetId, range, defaultAssetId, excludeLiabilities, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Returns portfolio overview scoped to a specific asset across all accounts.
     * @summary Get Portfolio Asset Overview
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} [defaultAssetId] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PortfolioApi
     */
    public getPortfolioAssetOverview(userId: string, assetId: number, defaultAssetId?: number, options?: RawAxiosRequestConfig) {
        return PortfolioApiFp(this.configuration).getPortfolioAssetOverview(userId, assetId, defaultAssetId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Retunrs information about the entire portfolio and statistics such as gains/losses
     * @summary Get Portfolio Overview
     * @param {string} userId 
     * @param {number} [defaultAssetId] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PortfolioApi
     */
    public getPortfolioOverview(userId: string, defaultAssetId?: number, options?: RawAxiosRequestConfig) {
        return PortfolioApiFp(this.configuration).getPortfolioOverview(userId, defaultAssetId, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * PropertiesApi - axios parameter creator
 * @export
 */
export const PropertiesApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Creates a property: its hidden asset priced at the given value, an account holding it, the transfer that brings it in, and links to existing loan accounts.
         * @summary Create Property
         * @param {string} userId 
         * @param {CreatePropertyRequest} createPropertyRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createProperty: async (userId: string, createPropertyRequest: CreatePropertyRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('createProperty', 'userId', userId)
            // verify required parameter 'createPropertyRequest' is not null or undefined
            assertParamExists('createProperty', 'createPropertyRequest', createPropertyRequest)
            const localVarPath = `/api/users/{user_id}/properties`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(createPropertyRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Gets the user\'s properties (real estate and vehicles) with their linked loan accounts.
         * @summary Get Properties
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getProperties: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getProperties', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/properties`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Links one of the user\'s loan accounts to a property. A loan finances at most one property.
         * @summary Link Property Loan
         * @param {string} accountId 
         * @param {string} userId 
         * @param {string} propertyId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        linkPropertyLoan: async (accountId: string, userId: string, propertyId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'accountId' is not null or undefined
            assertParamExists('linkPropertyLoan', 'accountId', accountId)
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('linkPropertyLoan', 'userId', userId)
            // verify required parameter 'propertyId' is not null or undefined
            assertParamExists('linkPropertyLoan', 'propertyId', propertyId)
            const localVarPath = `/api/users/{user_id}/properties/{property_id}/loans/{account_id}`
                .replace(`{${"account_id"}}`, encodeURIComponent(String(accountId)))
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"property_id"}}`, encodeURIComponent(String(propertyId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Unlinks a loan account from a property. The account itself is unchanged.
         * @summary Unlink Property Loan
         * @param {string} accountId 
         * @param {string} userId 
         * @param {string} propertyId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        unlinkPropertyLoan: async (accountId: string, userId: string, propertyId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'accountId' is not null or undefined
            assertParamExists('unlinkPropertyLoan', 'accountId', accountId)
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('unlinkPropertyLoan', 'userId', userId)
            // verify required parameter 'propertyId' is not null or undefined
            assertParamExists('unlinkPropertyLoan', 'propertyId', propertyId)
            const localVarPath = `/api/users/{user_id}/properties/{property_id}/loans/{account_id}`
                .replace(`{${"account_id"}}`, encodeURIComponent(String(accountId)))
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"property_id"}}`, encodeURIComponent(String(propertyId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Renames a property (its account and asset together) and changes the user\'s ownership share.
         * @summary Update Property
         * @param {string} userId 
         * @param {string} propertyId 
         * @param {UpdateProperty} updateProperty 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        updateProperty: async (userId: string, propertyId: string, updateProperty: UpdateProperty, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('updateProperty', 'userId', userId)
            // verify required parameter 'propertyId' is not null or undefined
            assertParamExists('updateProperty', 'propertyId', propertyId)
            // verify required parameter 'updateProperty' is not null or undefined
            assertParamExists('updateProperty', 'updateProperty', updateProperty)
            const localVarPath = `/api/users/{user_id}/properties/{property_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"property_id"}}`, encodeURIComponent(String(propertyId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(updateProperty, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * PropertiesApi - functional programming interface
 * @export
 */
export const PropertiesApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = PropertiesApiAxiosParamCreator(configuration)
    return {
        /**
         * Creates a property: its hidden asset priced at the given value, an account holding it, the transfer that brings it in, and links to existing loan accounts.
         * @summary Create Property
         * @param {string} userId 
         * @param {CreatePropertyRequest} createPropertyRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async createProperty(userId: string, createPropertyRequest: CreatePropertyRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<IdentifiableProperty>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.createProperty(userId, createPropertyRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['PropertiesApi.createProperty']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Gets the user\'s properties (real estate and vehicles) with their linked loan accounts.
         * @summary Get Properties
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getProperties(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetPropertiesResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getProperties(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['PropertiesApi.getProperties']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Links one of the user\'s loan accounts to a property. A loan finances at most one property.
         * @summary Link Property Loan
         * @param {string} accountId 
         * @param {string} userId 
         * @param {string} propertyId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async linkPropertyLoan(accountId: string, userId: string, propertyId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.linkPropertyLoan(accountId, userId, propertyId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['PropertiesApi.linkPropertyLoan']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Unlinks a loan account from a property. The account itself is unchanged.
         * @summary Unlink Property Loan
         * @param {string} accountId 
         * @param {string} userId 
         * @param {string} propertyId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async unlinkPropertyLoan(accountId: string, userId: string, propertyId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.unlinkPropertyLoan(accountId, userId, propertyId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['PropertiesApi.unlinkPropertyLoan']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Renames a property (its account and asset together) and changes the user\'s ownership share.
         * @summary Update Property
         * @param {string} userId 
         * @param {string} propertyId 
         * @param {UpdateProperty} updateProperty 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async updateProperty(userId: string, propertyId: string, updateProperty: UpdateProperty, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<UpdateProperty>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.updateProperty(userId, propertyId, updateProperty, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['PropertiesApi.updateProperty']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * PropertiesApi - factory interface
 * @export
 */
export const PropertiesApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = PropertiesApiFp(configuration)
    return {
        /**
         * Creates a property: its hidden asset priced at the given value, an account holding it, the transfer that brings it in, and links to existing loan accounts.
         * @summary Create Property
         * @param {string} userId 
         * @param {CreatePropertyRequest} createPropertyRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        createProperty(userId: string, createPropertyRequest: CreatePropertyRequest, options?: RawAxiosRequestConfig): AxiosPromise<IdentifiableProperty> {
            return localVarFp.createProperty(userId, createPropertyRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Gets the user\'s properties (real estate and vehicles) with their linked loan accounts.
         * @summary Get Properties
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getProperties(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetPropertiesResponse> {
            return localVarFp.getProperties(userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Links one of the user\'s loan accounts to a property. A loan finances at most one property.
         * @summary Link Property Loan
         * @param {string} accountId 
         * @param {string} userId 
         * @param {string} propertyId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        linkPropertyLoan(accountId: string, userId: string, propertyId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.linkPropertyLoan(accountId, userId, propertyId, options).then((request) => request(axios, basePath));
        },
        /**
         * Unlinks a loan account from a property. The account itself is unchanged.
         * @summary Unlink Property Loan
         * @param {string} accountId 
         * @param {string} userId 
         * @param {string} propertyId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        unlinkPropertyLoan(accountId: string, userId: string, propertyId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.unlinkPropertyLoan(accountId, userId, propertyId, options).then((request) => request(axios, basePath));
        },
        /**
         * Renames a property (its account and asset together) and changes the user\'s ownership share.
         * @summary Update Property
         * @param {string} userId 
         * @param {string} propertyId 
         * @param {UpdateProperty} updateProperty 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        updateProperty(userId: string, propertyId: string, updateProperty: UpdateProperty, options?: RawAxiosRequestConfig): AxiosPromise<UpdateProperty> {
            return localVarFp.updateProperty(userId, propertyId, updateProperty, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * PropertiesApi - interface
 * @export
 * @interface PropertiesApi
 */
export interface PropertiesApiInterface {
    /**
     * Creates a property: its hidden asset priced at the given value, an account holding it, the transfer that brings it in, and links to existing loan accounts.
     * @summary Create Property
     * @param {string} userId 
     * @param {CreatePropertyRequest} createPropertyRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PropertiesApiInterface
     */
    createProperty(userId: string, createPropertyRequest: CreatePropertyRequest, options?: RawAxiosRequestConfig): AxiosPromise<IdentifiableProperty>;

    /**
     * Gets the user\'s properties (real estate and vehicles) with their linked loan accounts.
     * @summary Get Properties
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PropertiesApiInterface
     */
    getProperties(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetPropertiesResponse>;

    /**
     * Links one of the user\'s loan accounts to a property. A loan finances at most one property.
     * @summary Link Property Loan
     * @param {string} accountId 
     * @param {string} userId 
     * @param {string} propertyId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PropertiesApiInterface
     */
    linkPropertyLoan(accountId: string, userId: string, propertyId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Unlinks a loan account from a property. The account itself is unchanged.
     * @summary Unlink Property Loan
     * @param {string} accountId 
     * @param {string} userId 
     * @param {string} propertyId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PropertiesApiInterface
     */
    unlinkPropertyLoan(accountId: string, userId: string, propertyId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Renames a property (its account and asset together) and changes the user\'s ownership share.
     * @summary Update Property
     * @param {string} userId 
     * @param {string} propertyId 
     * @param {UpdateProperty} updateProperty 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PropertiesApiInterface
     */
    updateProperty(userId: string, propertyId: string, updateProperty: UpdateProperty, options?: RawAxiosRequestConfig): AxiosPromise<UpdateProperty>;

}

/**
 * PropertiesApi - object-oriented interface
 * @export
 * @class PropertiesApi
 * @extends {BaseAPI}
 */
export class PropertiesApi extends BaseAPI implements PropertiesApiInterface {
    /**
     * Creates a property: its hidden asset priced at the given value, an account holding it, the transfer that brings it in, and links to existing loan accounts.
     * @summary Create Property
     * @param {string} userId 
     * @param {CreatePropertyRequest} createPropertyRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PropertiesApi
     */
    public createProperty(userId: string, createPropertyRequest: CreatePropertyRequest, options?: RawAxiosRequestConfig) {
        return PropertiesApiFp(this.configuration).createProperty(userId, createPropertyRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Gets the user\'s properties (real estate and vehicles) with their linked loan accounts.
     * @summary Get Properties
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PropertiesApi
     */
    public getProperties(userId: string, options?: RawAxiosRequestConfig) {
        return PropertiesApiFp(this.configuration).getProperties(userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Links one of the user\'s loan accounts to a property. A loan finances at most one property.
     * @summary Link Property Loan
     * @param {string} accountId 
     * @param {string} userId 
     * @param {string} propertyId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PropertiesApi
     */
    public linkPropertyLoan(accountId: string, userId: string, propertyId: string, options?: RawAxiosRequestConfig) {
        return PropertiesApiFp(this.configuration).linkPropertyLoan(accountId, userId, propertyId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Unlinks a loan account from a property. The account itself is unchanged.
     * @summary Unlink Property Loan
     * @param {string} accountId 
     * @param {string} userId 
     * @param {string} propertyId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PropertiesApi
     */
    public unlinkPropertyLoan(accountId: string, userId: string, propertyId: string, options?: RawAxiosRequestConfig) {
        return PropertiesApiFp(this.configuration).unlinkPropertyLoan(accountId, userId, propertyId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Renames a property (its account and asset together) and changes the user\'s ownership share.
     * @summary Update Property
     * @param {string} userId 
     * @param {string} propertyId 
     * @param {UpdateProperty} updateProperty 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof PropertiesApi
     */
    public updateProperty(userId: string, propertyId: string, updateProperty: UpdateProperty, options?: RawAxiosRequestConfig) {
        return PropertiesApiFp(this.configuration).updateProperty(userId, propertyId, updateProperty, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * TransactionGroupsApi - axios parameter creator
 * @export
 */
export const TransactionGroupsApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Adds a group of transactions with metadata related to all of them.
         * @summary Add new
         * @param {string} userId 
         * @param {TransactionGroupTransactionWithEntries} transactionGroupTransactionWithEntries 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        addTransactionGroup: async (userId: string, transactionGroupTransactionWithEntries: TransactionGroupTransactionWithEntries, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('addTransactionGroup', 'userId', userId)
            // verify required parameter 'transactionGroupTransactionWithEntries' is not null or undefined
            assertParamExists('addTransactionGroup', 'transactionGroupTransactionWithEntries', transactionGroupTransactionWithEntries)
            const localVarPath = `/api/users/{user_id}/transactions/groups`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(transactionGroupTransactionWithEntries, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Deletes the entire transaction group and associated transactions within it.
         * @summary Delete existing
         * @param {string} groupId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteAnExistingTransactionGroup: async (groupId: string, userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'groupId' is not null or undefined
            assertParamExists('deleteAnExistingTransactionGroup', 'groupId', groupId)
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('deleteAnExistingTransactionGroup', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/transactions/groups/{group_id}`
                .replace(`{${"group_id"}}`, encodeURIComponent(String(groupId)))
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Retrieves a paginated list of transaction groups
         * @summary Get all
         * @param {string} userId 
         * @param {number} [limit] 
         * @param {string} [cursor] 
         * @param {number} [start] 
         * @param {number} [count] 
         * @param {string} [query] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getTransactionGroups: async (userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getTransactionGroups', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/transactions/groups`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (limit !== undefined) {
                localVarQueryParameter['limit'] = limit;
            }

            if (cursor !== undefined) {
                localVarQueryParameter['cursor'] = cursor;
            }

            if (start !== undefined) {
                localVarQueryParameter['start'] = start;
            }

            if (count !== undefined) {
                localVarQueryParameter['count'] = count;
            }

            if (query !== undefined) {
                localVarQueryParameter['query'] = query;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Creates a new transaction group from existing individual transactions. The provided transaction IDs will be moved from individual to the new group.
         * @summary Group individual transactions
         * @param {string} userId 
         * @param {TransactionGroupIdentifiableTransactionWithIdentifiableEntries} transactionGroupIdentifiableTransactionWithIdentifiableEntries 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        groupIndividualTransactions: async (userId: string, transactionGroupIdentifiableTransactionWithIdentifiableEntries: TransactionGroupIdentifiableTransactionWithIdentifiableEntries, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('groupIndividualTransactions', 'userId', userId)
            // verify required parameter 'transactionGroupIdentifiableTransactionWithIdentifiableEntries' is not null or undefined
            assertParamExists('groupIndividualTransactions', 'transactionGroupIdentifiableTransactionWithIdentifiableEntries', transactionGroupIdentifiableTransactionWithIdentifiableEntries)
            const localVarPath = `/api/users/{user_id}/transactions/groups`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(transactionGroupIdentifiableTransactionWithIdentifiableEntries, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * If the transactions array is updated with an existing transaction id, that transaction will be moved from individual to a group.
         * @summary Update existing
         * @param {string} groupId 
         * @param {string} userId 
         * @param {TransactionGroupIdentifiableTransactionWithIdentifiableEntries} transactionGroupIdentifiableTransactionWithIdentifiableEntries 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        updateTransactionGroup: async (groupId: string, userId: string, transactionGroupIdentifiableTransactionWithIdentifiableEntries: TransactionGroupIdentifiableTransactionWithIdentifiableEntries, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'groupId' is not null or undefined
            assertParamExists('updateTransactionGroup', 'groupId', groupId)
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('updateTransactionGroup', 'userId', userId)
            // verify required parameter 'transactionGroupIdentifiableTransactionWithIdentifiableEntries' is not null or undefined
            assertParamExists('updateTransactionGroup', 'transactionGroupIdentifiableTransactionWithIdentifiableEntries', transactionGroupIdentifiableTransactionWithIdentifiableEntries)
            const localVarPath = `/api/users/{user_id}/transactions/groups/{group_id}`
                .replace(`{${"group_id"}}`, encodeURIComponent(String(groupId)))
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(transactionGroupIdentifiableTransactionWithIdentifiableEntries, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * TransactionGroupsApi - functional programming interface
 * @export
 */
export const TransactionGroupsApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = TransactionGroupsApiAxiosParamCreator(configuration)
    return {
        /**
         * Adds a group of transactions with metadata related to all of them.
         * @summary Add new
         * @param {string} userId 
         * @param {TransactionGroupTransactionWithEntries} transactionGroupTransactionWithEntries 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async addTransactionGroup(userId: string, transactionGroupTransactionWithEntries: TransactionGroupTransactionWithEntries, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AddTransactionGroupResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.addTransactionGroup(userId, transactionGroupTransactionWithEntries, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['TransactionGroupsApi.addTransactionGroup']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Deletes the entire transaction group and associated transactions within it.
         * @summary Delete existing
         * @param {string} groupId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async deleteAnExistingTransactionGroup(groupId: string, userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.deleteAnExistingTransactionGroup(groupId, userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['TransactionGroupsApi.deleteAnExistingTransactionGroup']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Retrieves a paginated list of transaction groups
         * @summary Get all
         * @param {string} userId 
         * @param {number} [limit] 
         * @param {string} [cursor] 
         * @param {number} [start] 
         * @param {number} [count] 
         * @param {string} [query] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getTransactionGroups(userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<TransactionGroupsPage>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getTransactionGroups(userId, limit, cursor, start, count, query, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['TransactionGroupsApi.getTransactionGroups']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Creates a new transaction group from existing individual transactions. The provided transaction IDs will be moved from individual to the new group.
         * @summary Group individual transactions
         * @param {string} userId 
         * @param {TransactionGroupIdentifiableTransactionWithIdentifiableEntries} transactionGroupIdentifiableTransactionWithIdentifiableEntries 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async groupIndividualTransactions(userId: string, transactionGroupIdentifiableTransactionWithIdentifiableEntries: TransactionGroupIdentifiableTransactionWithIdentifiableEntries, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AddTransactionGroupResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.groupIndividualTransactions(userId, transactionGroupIdentifiableTransactionWithIdentifiableEntries, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['TransactionGroupsApi.groupIndividualTransactions']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * If the transactions array is updated with an existing transaction id, that transaction will be moved from individual to a group.
         * @summary Update existing
         * @param {string} groupId 
         * @param {string} userId 
         * @param {TransactionGroupIdentifiableTransactionWithIdentifiableEntries} transactionGroupIdentifiableTransactionWithIdentifiableEntries 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async updateTransactionGroup(groupId: string, userId: string, transactionGroupIdentifiableTransactionWithIdentifiableEntries: TransactionGroupIdentifiableTransactionWithIdentifiableEntries, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<UpdateTransactionGroupResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.updateTransactionGroup(groupId, userId, transactionGroupIdentifiableTransactionWithIdentifiableEntries, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['TransactionGroupsApi.updateTransactionGroup']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * TransactionGroupsApi - factory interface
 * @export
 */
export const TransactionGroupsApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = TransactionGroupsApiFp(configuration)
    return {
        /**
         * Adds a group of transactions with metadata related to all of them.
         * @summary Add new
         * @param {string} userId 
         * @param {TransactionGroupTransactionWithEntries} transactionGroupTransactionWithEntries 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        addTransactionGroup(userId: string, transactionGroupTransactionWithEntries: TransactionGroupTransactionWithEntries, options?: RawAxiosRequestConfig): AxiosPromise<AddTransactionGroupResponse> {
            return localVarFp.addTransactionGroup(userId, transactionGroupTransactionWithEntries, options).then((request) => request(axios, basePath));
        },
        /**
         * Deletes the entire transaction group and associated transactions within it.
         * @summary Delete existing
         * @param {string} groupId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteAnExistingTransactionGroup(groupId: string, userId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.deleteAnExistingTransactionGroup(groupId, userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Retrieves a paginated list of transaction groups
         * @summary Get all
         * @param {string} userId 
         * @param {number} [limit] 
         * @param {string} [cursor] 
         * @param {number} [start] 
         * @param {number} [count] 
         * @param {string} [query] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getTransactionGroups(userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, options?: RawAxiosRequestConfig): AxiosPromise<TransactionGroupsPage> {
            return localVarFp.getTransactionGroups(userId, limit, cursor, start, count, query, options).then((request) => request(axios, basePath));
        },
        /**
         * Creates a new transaction group from existing individual transactions. The provided transaction IDs will be moved from individual to the new group.
         * @summary Group individual transactions
         * @param {string} userId 
         * @param {TransactionGroupIdentifiableTransactionWithIdentifiableEntries} transactionGroupIdentifiableTransactionWithIdentifiableEntries 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        groupIndividualTransactions(userId: string, transactionGroupIdentifiableTransactionWithIdentifiableEntries: TransactionGroupIdentifiableTransactionWithIdentifiableEntries, options?: RawAxiosRequestConfig): AxiosPromise<AddTransactionGroupResponse> {
            return localVarFp.groupIndividualTransactions(userId, transactionGroupIdentifiableTransactionWithIdentifiableEntries, options).then((request) => request(axios, basePath));
        },
        /**
         * If the transactions array is updated with an existing transaction id, that transaction will be moved from individual to a group.
         * @summary Update existing
         * @param {string} groupId 
         * @param {string} userId 
         * @param {TransactionGroupIdentifiableTransactionWithIdentifiableEntries} transactionGroupIdentifiableTransactionWithIdentifiableEntries 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        updateTransactionGroup(groupId: string, userId: string, transactionGroupIdentifiableTransactionWithIdentifiableEntries: TransactionGroupIdentifiableTransactionWithIdentifiableEntries, options?: RawAxiosRequestConfig): AxiosPromise<UpdateTransactionGroupResponse> {
            return localVarFp.updateTransactionGroup(groupId, userId, transactionGroupIdentifiableTransactionWithIdentifiableEntries, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * TransactionGroupsApi - interface
 * @export
 * @interface TransactionGroupsApi
 */
export interface TransactionGroupsApiInterface {
    /**
     * Adds a group of transactions with metadata related to all of them.
     * @summary Add new
     * @param {string} userId 
     * @param {TransactionGroupTransactionWithEntries} transactionGroupTransactionWithEntries 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionGroupsApiInterface
     */
    addTransactionGroup(userId: string, transactionGroupTransactionWithEntries: TransactionGroupTransactionWithEntries, options?: RawAxiosRequestConfig): AxiosPromise<AddTransactionGroupResponse>;

    /**
     * Deletes the entire transaction group and associated transactions within it.
     * @summary Delete existing
     * @param {string} groupId 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionGroupsApiInterface
     */
    deleteAnExistingTransactionGroup(groupId: string, userId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Retrieves a paginated list of transaction groups
     * @summary Get all
     * @param {string} userId 
     * @param {number} [limit] 
     * @param {string} [cursor] 
     * @param {number} [start] 
     * @param {number} [count] 
     * @param {string} [query] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionGroupsApiInterface
     */
    getTransactionGroups(userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, options?: RawAxiosRequestConfig): AxiosPromise<TransactionGroupsPage>;

    /**
     * Creates a new transaction group from existing individual transactions. The provided transaction IDs will be moved from individual to the new group.
     * @summary Group individual transactions
     * @param {string} userId 
     * @param {TransactionGroupIdentifiableTransactionWithIdentifiableEntries} transactionGroupIdentifiableTransactionWithIdentifiableEntries 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionGroupsApiInterface
     */
    groupIndividualTransactions(userId: string, transactionGroupIdentifiableTransactionWithIdentifiableEntries: TransactionGroupIdentifiableTransactionWithIdentifiableEntries, options?: RawAxiosRequestConfig): AxiosPromise<AddTransactionGroupResponse>;

    /**
     * If the transactions array is updated with an existing transaction id, that transaction will be moved from individual to a group.
     * @summary Update existing
     * @param {string} groupId 
     * @param {string} userId 
     * @param {TransactionGroupIdentifiableTransactionWithIdentifiableEntries} transactionGroupIdentifiableTransactionWithIdentifiableEntries 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionGroupsApiInterface
     */
    updateTransactionGroup(groupId: string, userId: string, transactionGroupIdentifiableTransactionWithIdentifiableEntries: TransactionGroupIdentifiableTransactionWithIdentifiableEntries, options?: RawAxiosRequestConfig): AxiosPromise<UpdateTransactionGroupResponse>;

}

/**
 * TransactionGroupsApi - object-oriented interface
 * @export
 * @class TransactionGroupsApi
 * @extends {BaseAPI}
 */
export class TransactionGroupsApi extends BaseAPI implements TransactionGroupsApiInterface {
    /**
     * Adds a group of transactions with metadata related to all of them.
     * @summary Add new
     * @param {string} userId 
     * @param {TransactionGroupTransactionWithEntries} transactionGroupTransactionWithEntries 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionGroupsApi
     */
    public addTransactionGroup(userId: string, transactionGroupTransactionWithEntries: TransactionGroupTransactionWithEntries, options?: RawAxiosRequestConfig) {
        return TransactionGroupsApiFp(this.configuration).addTransactionGroup(userId, transactionGroupTransactionWithEntries, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Deletes the entire transaction group and associated transactions within it.
     * @summary Delete existing
     * @param {string} groupId 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionGroupsApi
     */
    public deleteAnExistingTransactionGroup(groupId: string, userId: string, options?: RawAxiosRequestConfig) {
        return TransactionGroupsApiFp(this.configuration).deleteAnExistingTransactionGroup(groupId, userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Retrieves a paginated list of transaction groups
     * @summary Get all
     * @param {string} userId 
     * @param {number} [limit] 
     * @param {string} [cursor] 
     * @param {number} [start] 
     * @param {number} [count] 
     * @param {string} [query] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionGroupsApi
     */
    public getTransactionGroups(userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, options?: RawAxiosRequestConfig) {
        return TransactionGroupsApiFp(this.configuration).getTransactionGroups(userId, limit, cursor, start, count, query, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Creates a new transaction group from existing individual transactions. The provided transaction IDs will be moved from individual to the new group.
     * @summary Group individual transactions
     * @param {string} userId 
     * @param {TransactionGroupIdentifiableTransactionWithIdentifiableEntries} transactionGroupIdentifiableTransactionWithIdentifiableEntries 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionGroupsApi
     */
    public groupIndividualTransactions(userId: string, transactionGroupIdentifiableTransactionWithIdentifiableEntries: TransactionGroupIdentifiableTransactionWithIdentifiableEntries, options?: RawAxiosRequestConfig) {
        return TransactionGroupsApiFp(this.configuration).groupIndividualTransactions(userId, transactionGroupIdentifiableTransactionWithIdentifiableEntries, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * If the transactions array is updated with an existing transaction id, that transaction will be moved from individual to a group.
     * @summary Update existing
     * @param {string} groupId 
     * @param {string} userId 
     * @param {TransactionGroupIdentifiableTransactionWithIdentifiableEntries} transactionGroupIdentifiableTransactionWithIdentifiableEntries 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionGroupsApi
     */
    public updateTransactionGroup(groupId: string, userId: string, transactionGroupIdentifiableTransactionWithIdentifiableEntries: TransactionGroupIdentifiableTransactionWithIdentifiableEntries, options?: RawAxiosRequestConfig) {
        return TransactionGroupsApiFp(this.configuration).updateTransactionGroup(groupId, userId, transactionGroupIdentifiableTransactionWithIdentifiableEntries, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * TransactionsApi - axios parameter creator
 * @export
 */
export const TransactionsApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Deleted any transaction, whether its individual or from a group.
         * @summary Delete existing
         * @param {string} transactionId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteAnExistingTransaction: async (transactionId: string, userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'transactionId' is not null or undefined
            assertParamExists('deleteAnExistingTransaction', 'transactionId', transactionId)
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('deleteAnExistingTransaction', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/transactions/{transaction_id}`
                .replace(`{${"transaction_id"}}`, encodeURIComponent(String(transactionId)))
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Deletes any combination of individual transactions and whole transaction groups in one call. Deleting a group also deletes every transaction inside it.
         * @summary Delete multiple
         * @param {string} userId 
         * @param {DeleteTransactionsRequest} deleteTransactionsRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteMultipleTransactionsAndGroups: async (userId: string, deleteTransactionsRequest: DeleteTransactionsRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('deleteMultipleTransactionsAndGroups', 'userId', userId)
            // verify required parameter 'deleteTransactionsRequest' is not null or undefined
            assertParamExists('deleteMultipleTransactionsAndGroups', 'deleteTransactionsRequest', deleteTransactionsRequest)
            const localVarPath = `/api/users/{user_id}/transactions`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(deleteTransactionsRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Returns paginated transactions involving an asset within one account.
         * @summary Get Account Asset Transactions
         * @param {string} userId 
         * @param {string} accountId 
         * @param {number} assetId 
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {boolean} [excludeLiabilities] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccountAssetTransactions: async (userId: string, accountId: string, assetId: number, count?: number, start?: number, excludeLiabilities?: boolean, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getAccountAssetTransactions', 'userId', userId)
            // verify required parameter 'accountId' is not null or undefined
            assertParamExists('getAccountAssetTransactions', 'accountId', accountId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('getAccountAssetTransactions', 'assetId', assetId)
            const localVarPath = `/api/users/{user_id}/accounts/{account_id}/assets/{asset_id}/transactions`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"account_id"}}`, encodeURIComponent(String(accountId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (count !== undefined) {
                localVarQueryParameter['count'] = count;
            }

            if (start !== undefined) {
                localVarQueryParameter['start'] = start;
            }

            if (excludeLiabilities !== undefined) {
                localVarQueryParameter['exclude_liabilities'] = excludeLiabilities;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Returns paginated transactions involving an asset across all accounts: transactions with an entry in the asset, and dividends it paid.
         * @summary Get Asset Transactions
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {boolean} [excludeLiabilities] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAssetTransactions: async (userId: string, assetId: number, count?: number, start?: number, excludeLiabilities?: boolean, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getAssetTransactions', 'userId', userId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('getAssetTransactions', 'assetId', assetId)
            const localVarPath = `/api/users/{user_id}/assets/{asset_id}/transactions`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (count !== undefined) {
                localVarQueryParameter['count'] = count;
            }

            if (start !== undefined) {
                localVarQueryParameter['start'] = start;
            }

            if (excludeLiabilities !== undefined) {
                localVarQueryParameter['exclude_liabilities'] = excludeLiabilities;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Retrieves a list of all individual and grouped transactions
         * @summary Get all
         * @param {string} userId 
         * @param {number} [limit] 
         * @param {string} [cursor] 
         * @param {number} [start] 
         * @param {number} [count] 
         * @param {string} [query] 
         * @param {Array<string>} [accountId] Only transactions with an entry on one of these accounts
         * @param {number} [assetId] Only transactions in this asset, including dividends it paid
         * @param {Array<number>} [categoryId] Only transactions in one of these categories
         * @param {Array<TransactionTypeFilter>} [transactionType] Only transactions of one of these types
         * @param {number} [dateFrom] Unix seconds. Only transactions dated at or after this moment
         * @param {number} [dateTo] Unix seconds. Only transactions dated at or before this moment
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getTransactions: async (userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, accountId?: Array<string>, assetId?: number, categoryId?: Array<number>, transactionType?: Array<TransactionTypeFilter>, dateFrom?: number, dateTo?: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getTransactions', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/transactions`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (limit !== undefined) {
                localVarQueryParameter['limit'] = limit;
            }

            if (cursor !== undefined) {
                localVarQueryParameter['cursor'] = cursor;
            }

            if (start !== undefined) {
                localVarQueryParameter['start'] = start;
            }

            if (count !== undefined) {
                localVarQueryParameter['count'] = count;
            }

            if (query !== undefined) {
                localVarQueryParameter['query'] = query;
            }

            if (accountId) {
                localVarQueryParameter['account_id'] = accountId;
            }

            if (assetId !== undefined) {
                localVarQueryParameter['asset_id'] = assetId;
            }

            if (categoryId) {
                localVarQueryParameter['category_id'] = categoryId;
            }

            if (transactionType) {
                localVarQueryParameter['transaction_type'] = transactionType;
            }

            if (dateFrom !== undefined) {
                localVarQueryParameter['date_from'] = dateFrom;
            }

            if (dateTo !== undefined) {
                localVarQueryParameter['date_to'] = dateTo;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Sets a transaction\'s visibility: default, ghost (pending review), or hidden.
         * @summary Set Visibility
         * @param {string} userId 
         * @param {string} transactionId 
         * @param {SetTransactionVisibilityRequest} setTransactionVisibilityRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        setTransactionVisibility: async (userId: string, transactionId: string, setTransactionVisibilityRequest: SetTransactionVisibilityRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('setTransactionVisibility', 'userId', userId)
            // verify required parameter 'transactionId' is not null or undefined
            assertParamExists('setTransactionVisibility', 'transactionId', transactionId)
            // verify required parameter 'setTransactionVisibilityRequest' is not null or undefined
            assertParamExists('setTransactionVisibility', 'setTransactionVisibilityRequest', setTransactionVisibilityRequest)
            const localVarPath = `/api/users/{user_id}/transactions/{transaction_id}/visibility`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"transaction_id"}}`, encodeURIComponent(String(transactionId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(setTransactionVisibilityRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Sets visibility for multiple transactions at once: default, ghost (pending review), or hidden.
         * @summary Set Visibility (bulk)
         * @param {string} userId 
         * @param {SetTransactionsVisibilityRequest} setTransactionsVisibilityRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        setVisibilityForMultipleTransactions: async (userId: string, setTransactionsVisibilityRequest: SetTransactionsVisibilityRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('setVisibilityForMultipleTransactions', 'userId', userId)
            // verify required parameter 'setTransactionsVisibilityRequest' is not null or undefined
            assertParamExists('setVisibilityForMultipleTransactions', 'setTransactionsVisibilityRequest', setTransactionsVisibilityRequest)
            const localVarPath = `/api/users/{user_id}/transactions/visibility`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(setTransactionsVisibilityRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * This is a generic update endpoint which does not assume whether transaction is individual or group. It only updates the contents of the transaction without moving it.
         * @summary Update existing
         * @param {string} transactionId 
         * @param {string} userId 
         * @param {UpdateTransactionRequest} updateTransactionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        updateAnExistingTransaction: async (transactionId: string, userId: string, updateTransactionRequest: UpdateTransactionRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'transactionId' is not null or undefined
            assertParamExists('updateAnExistingTransaction', 'transactionId', transactionId)
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('updateAnExistingTransaction', 'userId', userId)
            // verify required parameter 'updateTransactionRequest' is not null or undefined
            assertParamExists('updateAnExistingTransaction', 'updateTransactionRequest', updateTransactionRequest)
            const localVarPath = `/api/users/{user_id}/transactions/{transaction_id}`
                .replace(`{${"transaction_id"}}`, encodeURIComponent(String(transactionId)))
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(updateTransactionRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * TransactionsApi - functional programming interface
 * @export
 */
export const TransactionsApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = TransactionsApiAxiosParamCreator(configuration)
    return {
        /**
         * Deleted any transaction, whether its individual or from a group.
         * @summary Delete existing
         * @param {string} transactionId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async deleteAnExistingTransaction(transactionId: string, userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.deleteAnExistingTransaction(transactionId, userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['TransactionsApi.deleteAnExistingTransaction']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Deletes any combination of individual transactions and whole transaction groups in one call. Deleting a group also deletes every transaction inside it.
         * @summary Delete multiple
         * @param {string} userId 
         * @param {DeleteTransactionsRequest} deleteTransactionsRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async deleteMultipleTransactionsAndGroups(userId: string, deleteTransactionsRequest: DeleteTransactionsRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.deleteMultipleTransactionsAndGroups(userId, deleteTransactionsRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['TransactionsApi.deleteMultipleTransactionsAndGroups']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Returns paginated transactions involving an asset within one account.
         * @summary Get Account Asset Transactions
         * @param {string} userId 
         * @param {string} accountId 
         * @param {number} assetId 
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {boolean} [excludeLiabilities] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAccountAssetTransactions(userId: string, accountId: string, assetId: number, count?: number, start?: number, excludeLiabilities?: boolean, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AccountTransactionsPage>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAccountAssetTransactions(userId, accountId, assetId, count, start, excludeLiabilities, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['TransactionsApi.getAccountAssetTransactions']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Returns paginated transactions involving an asset across all accounts: transactions with an entry in the asset, and dividends it paid.
         * @summary Get Asset Transactions
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {boolean} [excludeLiabilities] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getAssetTransactions(userId: string, assetId: number, count?: number, start?: number, excludeLiabilities?: boolean, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AccountTransactionsPage>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getAssetTransactions(userId, assetId, count, start, excludeLiabilities, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['TransactionsApi.getAssetTransactions']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Retrieves a list of all individual and grouped transactions
         * @summary Get all
         * @param {string} userId 
         * @param {number} [limit] 
         * @param {string} [cursor] 
         * @param {number} [start] 
         * @param {number} [count] 
         * @param {string} [query] 
         * @param {Array<string>} [accountId] Only transactions with an entry on one of these accounts
         * @param {number} [assetId] Only transactions in this asset, including dividends it paid
         * @param {Array<number>} [categoryId] Only transactions in one of these categories
         * @param {Array<TransactionTypeFilter>} [transactionType] Only transactions of one of these types
         * @param {number} [dateFrom] Unix seconds. Only transactions dated at or after this moment
         * @param {number} [dateTo] Unix seconds. Only transactions dated at or before this moment
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getTransactions(userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, accountId?: Array<string>, assetId?: number, categoryId?: Array<number>, transactionType?: Array<TransactionTypeFilter>, dateFrom?: number, dateTo?: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<CombinedTransactionsPage>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getTransactions(userId, limit, cursor, start, count, query, accountId, assetId, categoryId, transactionType, dateFrom, dateTo, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['TransactionsApi.getTransactions']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Sets a transaction\'s visibility: default, ghost (pending review), or hidden.
         * @summary Set Visibility
         * @param {string} userId 
         * @param {string} transactionId 
         * @param {SetTransactionVisibilityRequest} setTransactionVisibilityRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async setTransactionVisibility(userId: string, transactionId: string, setTransactionVisibilityRequest: SetTransactionVisibilityRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.setTransactionVisibility(userId, transactionId, setTransactionVisibilityRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['TransactionsApi.setTransactionVisibility']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Sets visibility for multiple transactions at once: default, ghost (pending review), or hidden.
         * @summary Set Visibility (bulk)
         * @param {string} userId 
         * @param {SetTransactionsVisibilityRequest} setTransactionsVisibilityRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async setVisibilityForMultipleTransactions(userId: string, setTransactionsVisibilityRequest: SetTransactionsVisibilityRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.setVisibilityForMultipleTransactions(userId, setTransactionsVisibilityRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['TransactionsApi.setVisibilityForMultipleTransactions']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * This is a generic update endpoint which does not assume whether transaction is individual or group. It only updates the contents of the transaction without moving it.
         * @summary Update existing
         * @param {string} transactionId 
         * @param {string} userId 
         * @param {UpdateTransactionRequest} updateTransactionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async updateAnExistingTransaction(transactionId: string, userId: string, updateTransactionRequest: UpdateTransactionRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<UpdateTransactionResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.updateAnExistingTransaction(transactionId, userId, updateTransactionRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['TransactionsApi.updateAnExistingTransaction']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * TransactionsApi - factory interface
 * @export
 */
export const TransactionsApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = TransactionsApiFp(configuration)
    return {
        /**
         * Deleted any transaction, whether its individual or from a group.
         * @summary Delete existing
         * @param {string} transactionId 
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteAnExistingTransaction(transactionId: string, userId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.deleteAnExistingTransaction(transactionId, userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Deletes any combination of individual transactions and whole transaction groups in one call. Deleting a group also deletes every transaction inside it.
         * @summary Delete multiple
         * @param {string} userId 
         * @param {DeleteTransactionsRequest} deleteTransactionsRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteMultipleTransactionsAndGroups(userId: string, deleteTransactionsRequest: DeleteTransactionsRequest, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.deleteMultipleTransactionsAndGroups(userId, deleteTransactionsRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Returns paginated transactions involving an asset within one account.
         * @summary Get Account Asset Transactions
         * @param {string} userId 
         * @param {string} accountId 
         * @param {number} assetId 
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {boolean} [excludeLiabilities] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAccountAssetTransactions(userId: string, accountId: string, assetId: number, count?: number, start?: number, excludeLiabilities?: boolean, options?: RawAxiosRequestConfig): AxiosPromise<AccountTransactionsPage> {
            return localVarFp.getAccountAssetTransactions(userId, accountId, assetId, count, start, excludeLiabilities, options).then((request) => request(axios, basePath));
        },
        /**
         * Returns paginated transactions involving an asset across all accounts: transactions with an entry in the asset, and dividends it paid.
         * @summary Get Asset Transactions
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} [count] 
         * @param {number} [start] 
         * @param {boolean} [excludeLiabilities] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getAssetTransactions(userId: string, assetId: number, count?: number, start?: number, excludeLiabilities?: boolean, options?: RawAxiosRequestConfig): AxiosPromise<AccountTransactionsPage> {
            return localVarFp.getAssetTransactions(userId, assetId, count, start, excludeLiabilities, options).then((request) => request(axios, basePath));
        },
        /**
         * Retrieves a list of all individual and grouped transactions
         * @summary Get all
         * @param {string} userId 
         * @param {number} [limit] 
         * @param {string} [cursor] 
         * @param {number} [start] 
         * @param {number} [count] 
         * @param {string} [query] 
         * @param {Array<string>} [accountId] Only transactions with an entry on one of these accounts
         * @param {number} [assetId] Only transactions in this asset, including dividends it paid
         * @param {Array<number>} [categoryId] Only transactions in one of these categories
         * @param {Array<TransactionTypeFilter>} [transactionType] Only transactions of one of these types
         * @param {number} [dateFrom] Unix seconds. Only transactions dated at or after this moment
         * @param {number} [dateTo] Unix seconds. Only transactions dated at or before this moment
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getTransactions(userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, accountId?: Array<string>, assetId?: number, categoryId?: Array<number>, transactionType?: Array<TransactionTypeFilter>, dateFrom?: number, dateTo?: number, options?: RawAxiosRequestConfig): AxiosPromise<CombinedTransactionsPage> {
            return localVarFp.getTransactions(userId, limit, cursor, start, count, query, accountId, assetId, categoryId, transactionType, dateFrom, dateTo, options).then((request) => request(axios, basePath));
        },
        /**
         * Sets a transaction\'s visibility: default, ghost (pending review), or hidden.
         * @summary Set Visibility
         * @param {string} userId 
         * @param {string} transactionId 
         * @param {SetTransactionVisibilityRequest} setTransactionVisibilityRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        setTransactionVisibility(userId: string, transactionId: string, setTransactionVisibilityRequest: SetTransactionVisibilityRequest, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.setTransactionVisibility(userId, transactionId, setTransactionVisibilityRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Sets visibility for multiple transactions at once: default, ghost (pending review), or hidden.
         * @summary Set Visibility (bulk)
         * @param {string} userId 
         * @param {SetTransactionsVisibilityRequest} setTransactionsVisibilityRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        setVisibilityForMultipleTransactions(userId: string, setTransactionsVisibilityRequest: SetTransactionsVisibilityRequest, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.setVisibilityForMultipleTransactions(userId, setTransactionsVisibilityRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * This is a generic update endpoint which does not assume whether transaction is individual or group. It only updates the contents of the transaction without moving it.
         * @summary Update existing
         * @param {string} transactionId 
         * @param {string} userId 
         * @param {UpdateTransactionRequest} updateTransactionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        updateAnExistingTransaction(transactionId: string, userId: string, updateTransactionRequest: UpdateTransactionRequest, options?: RawAxiosRequestConfig): AxiosPromise<UpdateTransactionResponse> {
            return localVarFp.updateAnExistingTransaction(transactionId, userId, updateTransactionRequest, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * TransactionsApi - interface
 * @export
 * @interface TransactionsApi
 */
export interface TransactionsApiInterface {
    /**
     * Deleted any transaction, whether its individual or from a group.
     * @summary Delete existing
     * @param {string} transactionId 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApiInterface
     */
    deleteAnExistingTransaction(transactionId: string, userId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Deletes any combination of individual transactions and whole transaction groups in one call. Deleting a group also deletes every transaction inside it.
     * @summary Delete multiple
     * @param {string} userId 
     * @param {DeleteTransactionsRequest} deleteTransactionsRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApiInterface
     */
    deleteMultipleTransactionsAndGroups(userId: string, deleteTransactionsRequest: DeleteTransactionsRequest, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Returns paginated transactions involving an asset within one account.
     * @summary Get Account Asset Transactions
     * @param {string} userId 
     * @param {string} accountId 
     * @param {number} assetId 
     * @param {number} [count] 
     * @param {number} [start] 
     * @param {boolean} [excludeLiabilities] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApiInterface
     */
    getAccountAssetTransactions(userId: string, accountId: string, assetId: number, count?: number, start?: number, excludeLiabilities?: boolean, options?: RawAxiosRequestConfig): AxiosPromise<AccountTransactionsPage>;

    /**
     * Returns paginated transactions involving an asset across all accounts: transactions with an entry in the asset, and dividends it paid.
     * @summary Get Asset Transactions
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} [count] 
     * @param {number} [start] 
     * @param {boolean} [excludeLiabilities] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApiInterface
     */
    getAssetTransactions(userId: string, assetId: number, count?: number, start?: number, excludeLiabilities?: boolean, options?: RawAxiosRequestConfig): AxiosPromise<AccountTransactionsPage>;

    /**
     * Retrieves a list of all individual and grouped transactions
     * @summary Get all
     * @param {string} userId 
     * @param {number} [limit] 
     * @param {string} [cursor] 
     * @param {number} [start] 
     * @param {number} [count] 
     * @param {string} [query] 
     * @param {Array<string>} [accountId] Only transactions with an entry on one of these accounts
     * @param {number} [assetId] Only transactions in this asset, including dividends it paid
     * @param {Array<number>} [categoryId] Only transactions in one of these categories
     * @param {Array<TransactionTypeFilter>} [transactionType] Only transactions of one of these types
     * @param {number} [dateFrom] Unix seconds. Only transactions dated at or after this moment
     * @param {number} [dateTo] Unix seconds. Only transactions dated at or before this moment
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApiInterface
     */
    getTransactions(userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, accountId?: Array<string>, assetId?: number, categoryId?: Array<number>, transactionType?: Array<TransactionTypeFilter>, dateFrom?: number, dateTo?: number, options?: RawAxiosRequestConfig): AxiosPromise<CombinedTransactionsPage>;

    /**
     * Sets a transaction\'s visibility: default, ghost (pending review), or hidden.
     * @summary Set Visibility
     * @param {string} userId 
     * @param {string} transactionId 
     * @param {SetTransactionVisibilityRequest} setTransactionVisibilityRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApiInterface
     */
    setTransactionVisibility(userId: string, transactionId: string, setTransactionVisibilityRequest: SetTransactionVisibilityRequest, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Sets visibility for multiple transactions at once: default, ghost (pending review), or hidden.
     * @summary Set Visibility (bulk)
     * @param {string} userId 
     * @param {SetTransactionsVisibilityRequest} setTransactionsVisibilityRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApiInterface
     */
    setVisibilityForMultipleTransactions(userId: string, setTransactionsVisibilityRequest: SetTransactionsVisibilityRequest, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * This is a generic update endpoint which does not assume whether transaction is individual or group. It only updates the contents of the transaction without moving it.
     * @summary Update existing
     * @param {string} transactionId 
     * @param {string} userId 
     * @param {UpdateTransactionRequest} updateTransactionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApiInterface
     */
    updateAnExistingTransaction(transactionId: string, userId: string, updateTransactionRequest: UpdateTransactionRequest, options?: RawAxiosRequestConfig): AxiosPromise<UpdateTransactionResponse>;

}

/**
 * TransactionsApi - object-oriented interface
 * @export
 * @class TransactionsApi
 * @extends {BaseAPI}
 */
export class TransactionsApi extends BaseAPI implements TransactionsApiInterface {
    /**
     * Deleted any transaction, whether its individual or from a group.
     * @summary Delete existing
     * @param {string} transactionId 
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApi
     */
    public deleteAnExistingTransaction(transactionId: string, userId: string, options?: RawAxiosRequestConfig) {
        return TransactionsApiFp(this.configuration).deleteAnExistingTransaction(transactionId, userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Deletes any combination of individual transactions and whole transaction groups in one call. Deleting a group also deletes every transaction inside it.
     * @summary Delete multiple
     * @param {string} userId 
     * @param {DeleteTransactionsRequest} deleteTransactionsRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApi
     */
    public deleteMultipleTransactionsAndGroups(userId: string, deleteTransactionsRequest: DeleteTransactionsRequest, options?: RawAxiosRequestConfig) {
        return TransactionsApiFp(this.configuration).deleteMultipleTransactionsAndGroups(userId, deleteTransactionsRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Returns paginated transactions involving an asset within one account.
     * @summary Get Account Asset Transactions
     * @param {string} userId 
     * @param {string} accountId 
     * @param {number} assetId 
     * @param {number} [count] 
     * @param {number} [start] 
     * @param {boolean} [excludeLiabilities] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApi
     */
    public getAccountAssetTransactions(userId: string, accountId: string, assetId: number, count?: number, start?: number, excludeLiabilities?: boolean, options?: RawAxiosRequestConfig) {
        return TransactionsApiFp(this.configuration).getAccountAssetTransactions(userId, accountId, assetId, count, start, excludeLiabilities, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Returns paginated transactions involving an asset across all accounts: transactions with an entry in the asset, and dividends it paid.
     * @summary Get Asset Transactions
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} [count] 
     * @param {number} [start] 
     * @param {boolean} [excludeLiabilities] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApi
     */
    public getAssetTransactions(userId: string, assetId: number, count?: number, start?: number, excludeLiabilities?: boolean, options?: RawAxiosRequestConfig) {
        return TransactionsApiFp(this.configuration).getAssetTransactions(userId, assetId, count, start, excludeLiabilities, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Retrieves a list of all individual and grouped transactions
     * @summary Get all
     * @param {string} userId 
     * @param {number} [limit] 
     * @param {string} [cursor] 
     * @param {number} [start] 
     * @param {number} [count] 
     * @param {string} [query] 
     * @param {Array<string>} [accountId] Only transactions with an entry on one of these accounts
     * @param {number} [assetId] Only transactions in this asset, including dividends it paid
     * @param {Array<number>} [categoryId] Only transactions in one of these categories
     * @param {Array<TransactionTypeFilter>} [transactionType] Only transactions of one of these types
     * @param {number} [dateFrom] Unix seconds. Only transactions dated at or after this moment
     * @param {number} [dateTo] Unix seconds. Only transactions dated at or before this moment
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApi
     */
    public getTransactions(userId: string, limit?: number, cursor?: string, start?: number, count?: number, query?: string, accountId?: Array<string>, assetId?: number, categoryId?: Array<number>, transactionType?: Array<TransactionTypeFilter>, dateFrom?: number, dateTo?: number, options?: RawAxiosRequestConfig) {
        return TransactionsApiFp(this.configuration).getTransactions(userId, limit, cursor, start, count, query, accountId, assetId, categoryId, transactionType, dateFrom, dateTo, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Sets a transaction\'s visibility: default, ghost (pending review), or hidden.
     * @summary Set Visibility
     * @param {string} userId 
     * @param {string} transactionId 
     * @param {SetTransactionVisibilityRequest} setTransactionVisibilityRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApi
     */
    public setTransactionVisibility(userId: string, transactionId: string, setTransactionVisibilityRequest: SetTransactionVisibilityRequest, options?: RawAxiosRequestConfig) {
        return TransactionsApiFp(this.configuration).setTransactionVisibility(userId, transactionId, setTransactionVisibilityRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Sets visibility for multiple transactions at once: default, ghost (pending review), or hidden.
     * @summary Set Visibility (bulk)
     * @param {string} userId 
     * @param {SetTransactionsVisibilityRequest} setTransactionsVisibilityRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApi
     */
    public setVisibilityForMultipleTransactions(userId: string, setTransactionsVisibilityRequest: SetTransactionsVisibilityRequest, options?: RawAxiosRequestConfig) {
        return TransactionsApiFp(this.configuration).setVisibilityForMultipleTransactions(userId, setTransactionsVisibilityRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * This is a generic update endpoint which does not assume whether transaction is individual or group. It only updates the contents of the transaction without moving it.
     * @summary Update existing
     * @param {string} transactionId 
     * @param {string} userId 
     * @param {UpdateTransactionRequest} updateTransactionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof TransactionsApi
     */
    public updateAnExistingTransaction(transactionId: string, userId: string, updateTransactionRequest: UpdateTransactionRequest, options?: RawAxiosRequestConfig) {
        return TransactionsApiFp(this.configuration).updateAnExistingTransaction(transactionId, userId, updateTransactionRequest, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * UserAssetsApi - axios parameter creator
 * @export
 */
export const UserAssetsApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Deletes manually added user asset along with all the related information about it. Return an error if the asset is in use or other assets are dependent on it as base.
         * @summary Delete user asset
         * @param {string} userId 
         * @param {number} assetId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteAsset: async (userId: string, assetId: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('deleteAsset', 'userId', userId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('deleteAsset', 'assetId', assetId)
            const localVarPath = `/api/users/{user_id}/assets/{asset_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Deletes user asset pair and its associated metadata.
         * @summary Delete user asset pair
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteAssetPair: async (userId: string, assetId: number, referenceId: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('deleteAssetPair', 'userId', userId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('deleteAssetPair', 'assetId', assetId)
            // verify required parameter 'referenceId' is not null or undefined
            assertParamExists('deleteAssetPair', 'referenceId', referenceId)
            const localVarPath = `/api/users/{user_id}/assets/{asset_id}/{reference_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)))
                .replace(`{${"reference_id"}}`, encodeURIComponent(String(referenceId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Request with no parameters deletes all rates related to a user asset and its pair. If the parameters are specified, it deletes only the subset of it.
         * @summary Delete user asset pair rates
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {number} startTimestamp From which timestamp delete the rates inclusive.
         * @param {number} endTimestamp Until which timestamp delete the rates inclusive.
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteAssetPairRates: async (userId: string, assetId: number, referenceId: number, startTimestamp: number, endTimestamp: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('deleteAssetPairRates', 'userId', userId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('deleteAssetPairRates', 'assetId', assetId)
            // verify required parameter 'referenceId' is not null or undefined
            assertParamExists('deleteAssetPairRates', 'referenceId', referenceId)
            // verify required parameter 'startTimestamp' is not null or undefined
            assertParamExists('deleteAssetPairRates', 'startTimestamp', startTimestamp)
            // verify required parameter 'endTimestamp' is not null or undefined
            assertParamExists('deleteAssetPairRates', 'endTimestamp', endTimestamp)
            const localVarPath = `/api/users/{user_id}/assets/{asset_id}/{reference_id}/rates`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)))
                .replace(`{${"reference_id"}}`, encodeURIComponent(String(referenceId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (startTimestamp !== undefined) {
                localVarQueryParameter['start_timestamp'] = startTimestamp;
            }

            if (endTimestamp !== undefined) {
                localVarQueryParameter['end_timestamp'] = endTimestamp;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Gets an custom asset added by user
         * @summary Get user asset
         * @param {string} userId 
         * @param {number} assetId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserAsset: async (userId: string, assetId: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getUserAsset', 'userId', userId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('getUserAsset', 'assetId', assetId)
            const localVarPath = `/api/users/{user_id}/assets/{asset_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Gets metadata about user asset pair
         * @summary Get user asset pair
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserAssetPair: async (userId: string, assetId: number, referenceId: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getUserAssetPair', 'userId', userId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('getUserAssetPair', 'assetId', assetId)
            // verify required parameter 'referenceId' is not null or undefined
            assertParamExists('getUserAssetPair', 'referenceId', referenceId)
            const localVarPath = `/api/users/{user_id}/assets/{asset_id}/{reference_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)))
                .replace(`{${"reference_id"}}`, encodeURIComponent(String(referenceId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Returns the asset\'s latest price in the reference currency, derived by hopping through the asset\'s base pair. Calling this endpoint means the result is a computed conversion, not an exact stored rate.
         * @summary Get converted asset pair (derived)
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserAssetPairConverted: async (options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            const localVarPath = `/api/users/{user_id}/assets/{asset_id}/{reference_id}/converted`;
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Returns the asset\'s price series in the reference currency, derived by hopping through the asset\'s base pair. Each historical point is converted at the pair\'s own rate for that date.
         * @summary Get converted asset pair rates series (derived)
         * @param {string} range 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserAssetPairConvertedRates: async (range: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'range' is not null or undefined
            assertParamExists('getUserAssetPairConvertedRates', 'range', range)
            const localVarPath = `/api/users/{user_id}/assets/{asset_id}/{reference_id}/converted/rates`;
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (range !== undefined) {
                localVarQueryParameter['range'] = range;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Gets user asset pair rates based on provided query params
         * @summary Get user asset pair rates
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {string} [range] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserAssetPairRates: async (userId: string, assetId: number, referenceId: number, range?: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getUserAssetPairRates', 'userId', userId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('getUserAssetPairRates', 'assetId', assetId)
            // verify required parameter 'referenceId' is not null or undefined
            assertParamExists('getUserAssetPairRates', 'referenceId', referenceId)
            const localVarPath = `/api/users/{user_id}/assets/{asset_id}/{reference_id}/rates`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)))
                .replace(`{${"reference_id"}}`, encodeURIComponent(String(referenceId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)

            if (range !== undefined) {
                localVarQueryParameter['range'] = range;
            }


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Gets all custom assets created by the user. Returns unpaginated results with lookup tables.
         * @summary List user assets
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserAssets: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getUserAssets', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/assets`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Adds a new reference pair to an existing user asset.
         * @summary Add user asset pair
         * @param {string} userId 
         * @param {number} assetId 
         * @param {AddAssetPairRequest} addAssetPairRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postAssetPair: async (userId: string, assetId: number, addAssetPairRequest: AddAssetPairRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('postAssetPair', 'userId', userId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('postAssetPair', 'assetId', assetId)
            // verify required parameter 'addAssetPairRequest' is not null or undefined
            assertParamExists('postAssetPair', 'addAssetPairRequest', addAssetPairRequest)
            const localVarPath = `/api/users/{user_id}/assets/{asset_id}/pairs`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(addAssetPairRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Adds a user defined asset.
         * @summary Add user asset
         * @param {string} userId 
         * @param {AddAssetRequest} addAssetRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postCustomAsset: async (userId: string, addAssetRequest: AddAssetRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('postCustomAsset', 'userId', userId)
            // verify required parameter 'addAssetRequest' is not null or undefined
            assertParamExists('postCustomAsset', 'addAssetRequest', addAssetRequest)
            const localVarPath = `/api/users/{user_id}/assets`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(addAssetRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Adds a list of user asset pair rates. The list may contain one or many elements. If the rate already exists, error will be returned.
         * @summary Add user asset pair rates
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {AddAssetPairRatesRequest} addAssetPairRatesRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postCustomAssetRates: async (userId: string, assetId: number, referenceId: number, addAssetPairRatesRequest: AddAssetPairRatesRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('postCustomAssetRates', 'userId', userId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('postCustomAssetRates', 'assetId', assetId)
            // verify required parameter 'referenceId' is not null or undefined
            assertParamExists('postCustomAssetRates', 'referenceId', referenceId)
            // verify required parameter 'addAssetPairRatesRequest' is not null or undefined
            assertParamExists('postCustomAssetRates', 'addAssetPairRatesRequest', addAssetPairRatesRequest)
            const localVarPath = `/api/users/{user_id}/assets/{asset_id}/{reference_id}/rates`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)))
                .replace(`{${"reference_id"}}`, encodeURIComponent(String(referenceId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(addAssetPairRatesRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Update already existing user defined asset.
         * @summary Update user asset
         * @param {string} userId 
         * @param {number} assetId 
         * @param {AddAssetRequest} addAssetRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        putCustomAsset: async (userId: string, assetId: number, addAssetRequest: AddAssetRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('putCustomAsset', 'userId', userId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('putCustomAsset', 'assetId', assetId)
            // verify required parameter 'addAssetRequest' is not null or undefined
            assertParamExists('putCustomAsset', 'addAssetRequest', addAssetRequest)
            const localVarPath = `/api/users/{user_id}/assets/{asset_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(addAssetRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Change the metadata related to user asset pair. As user asset pair is not uniquely identifiable we do not need a POST to create it. It is created by default as you add rates, and this endpoint serves as a way to add or update metadata.
         * @summary Update user asset pair metadata
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {UserAssetPairMetadata} userAssetPairMetadata 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        putCustomAssetPair: async (userId: string, assetId: number, referenceId: number, userAssetPairMetadata: UserAssetPairMetadata, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('putCustomAssetPair', 'userId', userId)
            // verify required parameter 'assetId' is not null or undefined
            assertParamExists('putCustomAssetPair', 'assetId', assetId)
            // verify required parameter 'referenceId' is not null or undefined
            assertParamExists('putCustomAssetPair', 'referenceId', referenceId)
            // verify required parameter 'userAssetPairMetadata' is not null or undefined
            assertParamExists('putCustomAssetPair', 'userAssetPairMetadata', userAssetPairMetadata)
            const localVarPath = `/api/users/{user_id}/assets/{asset_id}/{reference_id}/usermetadata`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"asset_id"}}`, encodeURIComponent(String(assetId)))
                .replace(`{${"reference_id"}}`, encodeURIComponent(String(referenceId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(userAssetPairMetadata, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * UserAssetsApi - functional programming interface
 * @export
 */
export const UserAssetsApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = UserAssetsApiAxiosParamCreator(configuration)
    return {
        /**
         * Deletes manually added user asset along with all the related information about it. Return an error if the asset is in use or other assets are dependent on it as base.
         * @summary Delete user asset
         * @param {string} userId 
         * @param {number} assetId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async deleteAsset(userId: string, assetId: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.deleteAsset(userId, assetId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserAssetsApi.deleteAsset']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Deletes user asset pair and its associated metadata.
         * @summary Delete user asset pair
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async deleteAssetPair(userId: string, assetId: number, referenceId: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.deleteAssetPair(userId, assetId, referenceId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserAssetsApi.deleteAssetPair']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Request with no parameters deletes all rates related to a user asset and its pair. If the parameters are specified, it deletes only the subset of it.
         * @summary Delete user asset pair rates
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {number} startTimestamp From which timestamp delete the rates inclusive.
         * @param {number} endTimestamp Until which timestamp delete the rates inclusive.
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async deleteAssetPairRates(userId: string, assetId: number, referenceId: number, startTimestamp: number, endTimestamp: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.deleteAssetPairRates(userId, assetId, referenceId, startTimestamp, endTimestamp, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserAssetsApi.deleteAssetPairRates']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Gets an custom asset added by user
         * @summary Get user asset
         * @param {string} userId 
         * @param {number} assetId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getUserAsset(userId: string, assetId: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetAssetResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getUserAsset(userId, assetId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserAssetsApi.getUserAsset']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Gets metadata about user asset pair
         * @summary Get user asset pair
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getUserAssetPair(userId: string, assetId: number, referenceId: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetUserAssetPairResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getUserAssetPair(userId, assetId, referenceId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserAssetsApi.getUserAssetPair']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Returns the asset\'s latest price in the reference currency, derived by hopping through the asset\'s base pair. Calling this endpoint means the result is a computed conversion, not an exact stored rate.
         * @summary Get converted asset pair (derived)
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getUserAssetPairConverted(options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AssetPairMetadata>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getUserAssetPairConverted(options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserAssetsApi.getUserAssetPairConverted']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Returns the asset\'s price series in the reference currency, derived by hopping through the asset\'s base pair. Each historical point is converted at the pair\'s own rate for that date.
         * @summary Get converted asset pair rates series (derived)
         * @param {string} range 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getUserAssetPairConvertedRates(range: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetAssetPairRatesResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getUserAssetPairConvertedRates(range, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserAssetsApi.getUserAssetPairConvertedRates']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Gets user asset pair rates based on provided query params
         * @summary Get user asset pair rates
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {string} [range] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getUserAssetPairRates(userId: string, assetId: number, referenceId: number, range?: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetAssetPairRatesResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getUserAssetPairRates(userId, assetId, referenceId, range, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserAssetsApi.getUserAssetPairRates']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Gets all custom assets created by the user. Returns unpaginated results with lookup tables.
         * @summary List user assets
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getUserAssets(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetUserAssetsResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getUserAssets(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserAssetsApi.getUserAssets']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Adds a new reference pair to an existing user asset.
         * @summary Add user asset pair
         * @param {string} userId 
         * @param {number} assetId 
         * @param {AddAssetPairRequest} addAssetPairRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async postAssetPair(userId: string, assetId: number, addAssetPairRequest: AddAssetPairRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AddAssetPairResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.postAssetPair(userId, assetId, addAssetPairRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserAssetsApi.postAssetPair']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Adds a user defined asset.
         * @summary Add user asset
         * @param {string} userId 
         * @param {AddAssetRequest} addAssetRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async postCustomAsset(userId: string, addAssetRequest: AddAssetRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AddAssetResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.postCustomAsset(userId, addAssetRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserAssetsApi.postCustomAsset']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Adds a list of user asset pair rates. The list may contain one or many elements. If the rate already exists, error will be returned.
         * @summary Add user asset pair rates
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {AddAssetPairRatesRequest} addAssetPairRatesRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async postCustomAssetRates(userId: string, assetId: number, referenceId: number, addAssetPairRatesRequest: AddAssetPairRatesRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AddAssetPairRatesRequest>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.postCustomAssetRates(userId, assetId, referenceId, addAssetPairRatesRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserAssetsApi.postCustomAssetRates']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Update already existing user defined asset.
         * @summary Update user asset
         * @param {string} userId 
         * @param {number} assetId 
         * @param {AddAssetRequest} addAssetRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async putCustomAsset(userId: string, assetId: number, addAssetRequest: AddAssetRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<AddAssetRequest>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.putCustomAsset(userId, assetId, addAssetRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserAssetsApi.putCustomAsset']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Change the metadata related to user asset pair. As user asset pair is not uniquely identifiable we do not need a POST to create it. It is created by default as you add rates, and this endpoint serves as a way to add or update metadata.
         * @summary Update user asset pair metadata
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {UserAssetPairMetadata} userAssetPairMetadata 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async putCustomAssetPair(userId: string, assetId: number, referenceId: number, userAssetPairMetadata: UserAssetPairMetadata, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<UserAssetPairMetadata>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.putCustomAssetPair(userId, assetId, referenceId, userAssetPairMetadata, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserAssetsApi.putCustomAssetPair']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * UserAssetsApi - factory interface
 * @export
 */
export const UserAssetsApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = UserAssetsApiFp(configuration)
    return {
        /**
         * Deletes manually added user asset along with all the related information about it. Return an error if the asset is in use or other assets are dependent on it as base.
         * @summary Delete user asset
         * @param {string} userId 
         * @param {number} assetId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteAsset(userId: string, assetId: number, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.deleteAsset(userId, assetId, options).then((request) => request(axios, basePath));
        },
        /**
         * Deletes user asset pair and its associated metadata.
         * @summary Delete user asset pair
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteAssetPair(userId: string, assetId: number, referenceId: number, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.deleteAssetPair(userId, assetId, referenceId, options).then((request) => request(axios, basePath));
        },
        /**
         * Request with no parameters deletes all rates related to a user asset and its pair. If the parameters are specified, it deletes only the subset of it.
         * @summary Delete user asset pair rates
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {number} startTimestamp From which timestamp delete the rates inclusive.
         * @param {number} endTimestamp Until which timestamp delete the rates inclusive.
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteAssetPairRates(userId: string, assetId: number, referenceId: number, startTimestamp: number, endTimestamp: number, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.deleteAssetPairRates(userId, assetId, referenceId, startTimestamp, endTimestamp, options).then((request) => request(axios, basePath));
        },
        /**
         * Gets an custom asset added by user
         * @summary Get user asset
         * @param {string} userId 
         * @param {number} assetId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserAsset(userId: string, assetId: number, options?: RawAxiosRequestConfig): AxiosPromise<GetAssetResponse> {
            return localVarFp.getUserAsset(userId, assetId, options).then((request) => request(axios, basePath));
        },
        /**
         * Gets metadata about user asset pair
         * @summary Get user asset pair
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserAssetPair(userId: string, assetId: number, referenceId: number, options?: RawAxiosRequestConfig): AxiosPromise<GetUserAssetPairResponse> {
            return localVarFp.getUserAssetPair(userId, assetId, referenceId, options).then((request) => request(axios, basePath));
        },
        /**
         * Returns the asset\'s latest price in the reference currency, derived by hopping through the asset\'s base pair. Calling this endpoint means the result is a computed conversion, not an exact stored rate.
         * @summary Get converted asset pair (derived)
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserAssetPairConverted(options?: RawAxiosRequestConfig): AxiosPromise<AssetPairMetadata> {
            return localVarFp.getUserAssetPairConverted(options).then((request) => request(axios, basePath));
        },
        /**
         * Returns the asset\'s price series in the reference currency, derived by hopping through the asset\'s base pair. Each historical point is converted at the pair\'s own rate for that date.
         * @summary Get converted asset pair rates series (derived)
         * @param {string} range 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserAssetPairConvertedRates(range: string, options?: RawAxiosRequestConfig): AxiosPromise<GetAssetPairRatesResponse> {
            return localVarFp.getUserAssetPairConvertedRates(range, options).then((request) => request(axios, basePath));
        },
        /**
         * Gets user asset pair rates based on provided query params
         * @summary Get user asset pair rates
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {string} [range] 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserAssetPairRates(userId: string, assetId: number, referenceId: number, range?: string, options?: RawAxiosRequestConfig): AxiosPromise<GetAssetPairRatesResponse> {
            return localVarFp.getUserAssetPairRates(userId, assetId, referenceId, range, options).then((request) => request(axios, basePath));
        },
        /**
         * Gets all custom assets created by the user. Returns unpaginated results with lookup tables.
         * @summary List user assets
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserAssets(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetUserAssetsResponse> {
            return localVarFp.getUserAssets(userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Adds a new reference pair to an existing user asset.
         * @summary Add user asset pair
         * @param {string} userId 
         * @param {number} assetId 
         * @param {AddAssetPairRequest} addAssetPairRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postAssetPair(userId: string, assetId: number, addAssetPairRequest: AddAssetPairRequest, options?: RawAxiosRequestConfig): AxiosPromise<AddAssetPairResponse> {
            return localVarFp.postAssetPair(userId, assetId, addAssetPairRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Adds a user defined asset.
         * @summary Add user asset
         * @param {string} userId 
         * @param {AddAssetRequest} addAssetRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postCustomAsset(userId: string, addAssetRequest: AddAssetRequest, options?: RawAxiosRequestConfig): AxiosPromise<AddAssetResponse> {
            return localVarFp.postCustomAsset(userId, addAssetRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Adds a list of user asset pair rates. The list may contain one or many elements. If the rate already exists, error will be returned.
         * @summary Add user asset pair rates
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {AddAssetPairRatesRequest} addAssetPairRatesRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postCustomAssetRates(userId: string, assetId: number, referenceId: number, addAssetPairRatesRequest: AddAssetPairRatesRequest, options?: RawAxiosRequestConfig): AxiosPromise<AddAssetPairRatesRequest> {
            return localVarFp.postCustomAssetRates(userId, assetId, referenceId, addAssetPairRatesRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Update already existing user defined asset.
         * @summary Update user asset
         * @param {string} userId 
         * @param {number} assetId 
         * @param {AddAssetRequest} addAssetRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        putCustomAsset(userId: string, assetId: number, addAssetRequest: AddAssetRequest, options?: RawAxiosRequestConfig): AxiosPromise<AddAssetRequest> {
            return localVarFp.putCustomAsset(userId, assetId, addAssetRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Change the metadata related to user asset pair. As user asset pair is not uniquely identifiable we do not need a POST to create it. It is created by default as you add rates, and this endpoint serves as a way to add or update metadata.
         * @summary Update user asset pair metadata
         * @param {string} userId 
         * @param {number} assetId 
         * @param {number} referenceId 
         * @param {UserAssetPairMetadata} userAssetPairMetadata 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        putCustomAssetPair(userId: string, assetId: number, referenceId: number, userAssetPairMetadata: UserAssetPairMetadata, options?: RawAxiosRequestConfig): AxiosPromise<UserAssetPairMetadata> {
            return localVarFp.putCustomAssetPair(userId, assetId, referenceId, userAssetPairMetadata, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * UserAssetsApi - interface
 * @export
 * @interface UserAssetsApi
 */
export interface UserAssetsApiInterface {
    /**
     * Deletes manually added user asset along with all the related information about it. Return an error if the asset is in use or other assets are dependent on it as base.
     * @summary Delete user asset
     * @param {string} userId 
     * @param {number} assetId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApiInterface
     */
    deleteAsset(userId: string, assetId: number, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Deletes user asset pair and its associated metadata.
     * @summary Delete user asset pair
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApiInterface
     */
    deleteAssetPair(userId: string, assetId: number, referenceId: number, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Request with no parameters deletes all rates related to a user asset and its pair. If the parameters are specified, it deletes only the subset of it.
     * @summary Delete user asset pair rates
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {number} startTimestamp From which timestamp delete the rates inclusive.
     * @param {number} endTimestamp Until which timestamp delete the rates inclusive.
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApiInterface
     */
    deleteAssetPairRates(userId: string, assetId: number, referenceId: number, startTimestamp: number, endTimestamp: number, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Gets an custom asset added by user
     * @summary Get user asset
     * @param {string} userId 
     * @param {number} assetId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApiInterface
     */
    getUserAsset(userId: string, assetId: number, options?: RawAxiosRequestConfig): AxiosPromise<GetAssetResponse>;

    /**
     * Gets metadata about user asset pair
     * @summary Get user asset pair
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApiInterface
     */
    getUserAssetPair(userId: string, assetId: number, referenceId: number, options?: RawAxiosRequestConfig): AxiosPromise<GetUserAssetPairResponse>;

    /**
     * Returns the asset\'s latest price in the reference currency, derived by hopping through the asset\'s base pair. Calling this endpoint means the result is a computed conversion, not an exact stored rate.
     * @summary Get converted asset pair (derived)
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApiInterface
     */
    getUserAssetPairConverted(options?: RawAxiosRequestConfig): AxiosPromise<AssetPairMetadata>;

    /**
     * Returns the asset\'s price series in the reference currency, derived by hopping through the asset\'s base pair. Each historical point is converted at the pair\'s own rate for that date.
     * @summary Get converted asset pair rates series (derived)
     * @param {string} range 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApiInterface
     */
    getUserAssetPairConvertedRates(range: string, options?: RawAxiosRequestConfig): AxiosPromise<GetAssetPairRatesResponse>;

    /**
     * Gets user asset pair rates based on provided query params
     * @summary Get user asset pair rates
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {string} [range] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApiInterface
     */
    getUserAssetPairRates(userId: string, assetId: number, referenceId: number, range?: string, options?: RawAxiosRequestConfig): AxiosPromise<GetAssetPairRatesResponse>;

    /**
     * Gets all custom assets created by the user. Returns unpaginated results with lookup tables.
     * @summary List user assets
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApiInterface
     */
    getUserAssets(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetUserAssetsResponse>;

    /**
     * Adds a new reference pair to an existing user asset.
     * @summary Add user asset pair
     * @param {string} userId 
     * @param {number} assetId 
     * @param {AddAssetPairRequest} addAssetPairRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApiInterface
     */
    postAssetPair(userId: string, assetId: number, addAssetPairRequest: AddAssetPairRequest, options?: RawAxiosRequestConfig): AxiosPromise<AddAssetPairResponse>;

    /**
     * Adds a user defined asset.
     * @summary Add user asset
     * @param {string} userId 
     * @param {AddAssetRequest} addAssetRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApiInterface
     */
    postCustomAsset(userId: string, addAssetRequest: AddAssetRequest, options?: RawAxiosRequestConfig): AxiosPromise<AddAssetResponse>;

    /**
     * Adds a list of user asset pair rates. The list may contain one or many elements. If the rate already exists, error will be returned.
     * @summary Add user asset pair rates
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {AddAssetPairRatesRequest} addAssetPairRatesRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApiInterface
     */
    postCustomAssetRates(userId: string, assetId: number, referenceId: number, addAssetPairRatesRequest: AddAssetPairRatesRequest, options?: RawAxiosRequestConfig): AxiosPromise<AddAssetPairRatesRequest>;

    /**
     * Update already existing user defined asset.
     * @summary Update user asset
     * @param {string} userId 
     * @param {number} assetId 
     * @param {AddAssetRequest} addAssetRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApiInterface
     */
    putCustomAsset(userId: string, assetId: number, addAssetRequest: AddAssetRequest, options?: RawAxiosRequestConfig): AxiosPromise<AddAssetRequest>;

    /**
     * Change the metadata related to user asset pair. As user asset pair is not uniquely identifiable we do not need a POST to create it. It is created by default as you add rates, and this endpoint serves as a way to add or update metadata.
     * @summary Update user asset pair metadata
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {UserAssetPairMetadata} userAssetPairMetadata 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApiInterface
     */
    putCustomAssetPair(userId: string, assetId: number, referenceId: number, userAssetPairMetadata: UserAssetPairMetadata, options?: RawAxiosRequestConfig): AxiosPromise<UserAssetPairMetadata>;

}

/**
 * UserAssetsApi - object-oriented interface
 * @export
 * @class UserAssetsApi
 * @extends {BaseAPI}
 */
export class UserAssetsApi extends BaseAPI implements UserAssetsApiInterface {
    /**
     * Deletes manually added user asset along with all the related information about it. Return an error if the asset is in use or other assets are dependent on it as base.
     * @summary Delete user asset
     * @param {string} userId 
     * @param {number} assetId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApi
     */
    public deleteAsset(userId: string, assetId: number, options?: RawAxiosRequestConfig) {
        return UserAssetsApiFp(this.configuration).deleteAsset(userId, assetId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Deletes user asset pair and its associated metadata.
     * @summary Delete user asset pair
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApi
     */
    public deleteAssetPair(userId: string, assetId: number, referenceId: number, options?: RawAxiosRequestConfig) {
        return UserAssetsApiFp(this.configuration).deleteAssetPair(userId, assetId, referenceId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Request with no parameters deletes all rates related to a user asset and its pair. If the parameters are specified, it deletes only the subset of it.
     * @summary Delete user asset pair rates
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {number} startTimestamp From which timestamp delete the rates inclusive.
     * @param {number} endTimestamp Until which timestamp delete the rates inclusive.
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApi
     */
    public deleteAssetPairRates(userId: string, assetId: number, referenceId: number, startTimestamp: number, endTimestamp: number, options?: RawAxiosRequestConfig) {
        return UserAssetsApiFp(this.configuration).deleteAssetPairRates(userId, assetId, referenceId, startTimestamp, endTimestamp, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Gets an custom asset added by user
     * @summary Get user asset
     * @param {string} userId 
     * @param {number} assetId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApi
     */
    public getUserAsset(userId: string, assetId: number, options?: RawAxiosRequestConfig) {
        return UserAssetsApiFp(this.configuration).getUserAsset(userId, assetId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Gets metadata about user asset pair
     * @summary Get user asset pair
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApi
     */
    public getUserAssetPair(userId: string, assetId: number, referenceId: number, options?: RawAxiosRequestConfig) {
        return UserAssetsApiFp(this.configuration).getUserAssetPair(userId, assetId, referenceId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Returns the asset\'s latest price in the reference currency, derived by hopping through the asset\'s base pair. Calling this endpoint means the result is a computed conversion, not an exact stored rate.
     * @summary Get converted asset pair (derived)
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApi
     */
    public getUserAssetPairConverted(options?: RawAxiosRequestConfig) {
        return UserAssetsApiFp(this.configuration).getUserAssetPairConverted(options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Returns the asset\'s price series in the reference currency, derived by hopping through the asset\'s base pair. Each historical point is converted at the pair\'s own rate for that date.
     * @summary Get converted asset pair rates series (derived)
     * @param {string} range 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApi
     */
    public getUserAssetPairConvertedRates(range: string, options?: RawAxiosRequestConfig) {
        return UserAssetsApiFp(this.configuration).getUserAssetPairConvertedRates(range, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Gets user asset pair rates based on provided query params
     * @summary Get user asset pair rates
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {string} [range] 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApi
     */
    public getUserAssetPairRates(userId: string, assetId: number, referenceId: number, range?: string, options?: RawAxiosRequestConfig) {
        return UserAssetsApiFp(this.configuration).getUserAssetPairRates(userId, assetId, referenceId, range, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Gets all custom assets created by the user. Returns unpaginated results with lookup tables.
     * @summary List user assets
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApi
     */
    public getUserAssets(userId: string, options?: RawAxiosRequestConfig) {
        return UserAssetsApiFp(this.configuration).getUserAssets(userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Adds a new reference pair to an existing user asset.
     * @summary Add user asset pair
     * @param {string} userId 
     * @param {number} assetId 
     * @param {AddAssetPairRequest} addAssetPairRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApi
     */
    public postAssetPair(userId: string, assetId: number, addAssetPairRequest: AddAssetPairRequest, options?: RawAxiosRequestConfig) {
        return UserAssetsApiFp(this.configuration).postAssetPair(userId, assetId, addAssetPairRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Adds a user defined asset.
     * @summary Add user asset
     * @param {string} userId 
     * @param {AddAssetRequest} addAssetRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApi
     */
    public postCustomAsset(userId: string, addAssetRequest: AddAssetRequest, options?: RawAxiosRequestConfig) {
        return UserAssetsApiFp(this.configuration).postCustomAsset(userId, addAssetRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Adds a list of user asset pair rates. The list may contain one or many elements. If the rate already exists, error will be returned.
     * @summary Add user asset pair rates
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {AddAssetPairRatesRequest} addAssetPairRatesRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApi
     */
    public postCustomAssetRates(userId: string, assetId: number, referenceId: number, addAssetPairRatesRequest: AddAssetPairRatesRequest, options?: RawAxiosRequestConfig) {
        return UserAssetsApiFp(this.configuration).postCustomAssetRates(userId, assetId, referenceId, addAssetPairRatesRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Update already existing user defined asset.
     * @summary Update user asset
     * @param {string} userId 
     * @param {number} assetId 
     * @param {AddAssetRequest} addAssetRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApi
     */
    public putCustomAsset(userId: string, assetId: number, addAssetRequest: AddAssetRequest, options?: RawAxiosRequestConfig) {
        return UserAssetsApiFp(this.configuration).putCustomAsset(userId, assetId, addAssetRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Change the metadata related to user asset pair. As user asset pair is not uniquely identifiable we do not need a POST to create it. It is created by default as you add rates, and this endpoint serves as a way to add or update metadata.
     * @summary Update user asset pair metadata
     * @param {string} userId 
     * @param {number} assetId 
     * @param {number} referenceId 
     * @param {UserAssetPairMetadata} userAssetPairMetadata 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserAssetsApi
     */
    public putCustomAssetPair(userId: string, assetId: number, referenceId: number, userAssetPairMetadata: UserAssetPairMetadata, options?: RawAxiosRequestConfig) {
        return UserAssetsApiFp(this.configuration).putCustomAssetPair(userId, assetId, referenceId, userAssetPairMetadata, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * UserCategoriesApi - axios parameter creator
 * @export
 */
export const UserCategoriesApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Deletes a user-specific category. Cannot delete global, system categories, or categories with transaction dependencies.
         * @summary Delete Category
         * @param {string} userId 
         * @param {number} categoryId Category ID
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteUserCategory: async (userId: string, categoryId: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('deleteUserCategory', 'userId', userId)
            // verify required parameter 'categoryId' is not null or undefined
            assertParamExists('deleteUserCategory', 'categoryId', categoryId)
            const localVarPath = `/api/users/{user_id}/categories/{category_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"category_id"}}`, encodeURIComponent(String(categoryId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Deletes a user-specific category type. Cannot delete global types or types with category dependencies.
         * @summary Delete Category Type
         * @param {string} userId 
         * @param {number} typeId Category type ID
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteUserCategoryType: async (userId: string, typeId: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('deleteUserCategoryType', 'userId', userId)
            // verify required parameter 'typeId' is not null or undefined
            assertParamExists('deleteUserCategoryType', 'typeId', typeId)
            const localVarPath = `/api/users/{user_id}/categories/types/{type_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"type_id"}}`, encodeURIComponent(String(typeId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Retrieves full list of custom user categories. Does not include global categories.
         * @summary Get Categories
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getCategories: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getCategories', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/categories`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Retrieves details of a specific category. User can only access global categories or their own categories.
         * @summary Get Category
         * @param {string} userId 
         * @param {number} categoryId Category ID
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserCategory: async (userId: string, categoryId: number, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getUserCategory', 'userId', userId)
            // verify required parameter 'categoryId' is not null or undefined
            assertParamExists('getUserCategory', 'categoryId', categoryId)
            const localVarPath = `/api/users/{user_id}/categories/{category_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"category_id"}}`, encodeURIComponent(String(categoryId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Retrieves all category types accessible to the user. Includes both global types and user-specific types.
         * @summary Get Category Types
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserCategoryTypes: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('getUserCategoryTypes', 'userId', userId)
            const localVarPath = `/api/users/{user_id}/categories/types`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'GET', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Creates a new user-specific category. Category name must be unique (case-insensitive) across global and user categories. Users are limited to 100 custom categories.
         * @summary Create Category
         * @param {string} userId 
         * @param {CreateCategoryRequest} createCategoryRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postUserCategory: async (userId: string, createCategoryRequest: CreateCategoryRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('postUserCategory', 'userId', userId)
            // verify required parameter 'createCategoryRequest' is not null or undefined
            assertParamExists('postUserCategory', 'createCategoryRequest', createCategoryRequest)
            const localVarPath = `/api/users/{user_id}/categories`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(createCategoryRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Creates a new user-specific category type. Type name must be unique across global and user types. Users are limited to 20 custom types.
         * @summary Create Category Type
         * @param {string} userId 
         * @param {CreateCategoryTypeRequest} createCategoryTypeRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postUserCategoryType: async (userId: string, createCategoryTypeRequest: CreateCategoryTypeRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('postUserCategoryType', 'userId', userId)
            // verify required parameter 'createCategoryTypeRequest' is not null or undefined
            assertParamExists('postUserCategoryType', 'createCategoryTypeRequest', createCategoryTypeRequest)
            const localVarPath = `/api/users/{user_id}/categories/types`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(createCategoryTypeRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Updates an existing user-specific category. Cannot update global or system categories. Category name must remain unique if changed.
         * @summary Update Category
         * @param {string} userId 
         * @param {number} categoryId Category ID
         * @param {CreateCategoryRequest} createCategoryRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        putUserCategory: async (userId: string, categoryId: number, createCategoryRequest: CreateCategoryRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('putUserCategory', 'userId', userId)
            // verify required parameter 'categoryId' is not null or undefined
            assertParamExists('putUserCategory', 'categoryId', categoryId)
            // verify required parameter 'createCategoryRequest' is not null or undefined
            assertParamExists('putUserCategory', 'createCategoryRequest', createCategoryRequest)
            const localVarPath = `/api/users/{user_id}/categories/{category_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"category_id"}}`, encodeURIComponent(String(categoryId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(createCategoryRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Updates an existing user-specific category type. Cannot update global types.
         * @summary Update Category Type
         * @param {string} userId 
         * @param {number} typeId Category type ID
         * @param {CreateCategoryTypeRequest} createCategoryTypeRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        putUserCategoryType: async (userId: string, typeId: number, createCategoryTypeRequest: CreateCategoryTypeRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('putUserCategoryType', 'userId', userId)
            // verify required parameter 'typeId' is not null or undefined
            assertParamExists('putUserCategoryType', 'typeId', typeId)
            // verify required parameter 'createCategoryTypeRequest' is not null or undefined
            assertParamExists('putUserCategoryType', 'createCategoryTypeRequest', createCategoryTypeRequest)
            const localVarPath = `/api/users/{user_id}/categories/types/{type_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)))
                .replace(`{${"type_id"}}`, encodeURIComponent(String(typeId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'PUT', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;

            // authentication auth_token required
            // http bearer authentication required
            await setBearerAuthToObject(localVarHeaderParameter, configuration)


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(createCategoryTypeRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * UserCategoriesApi - functional programming interface
 * @export
 */
export const UserCategoriesApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = UserCategoriesApiAxiosParamCreator(configuration)
    return {
        /**
         * Deletes a user-specific category. Cannot delete global, system categories, or categories with transaction dependencies.
         * @summary Delete Category
         * @param {string} userId 
         * @param {number} categoryId Category ID
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async deleteUserCategory(userId: string, categoryId: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.deleteUserCategory(userId, categoryId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserCategoriesApi.deleteUserCategory']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Deletes a user-specific category type. Cannot delete global types or types with category dependencies.
         * @summary Delete Category Type
         * @param {string} userId 
         * @param {number} typeId Category type ID
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async deleteUserCategoryType(userId: string, typeId: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.deleteUserCategoryType(userId, typeId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserCategoriesApi.deleteUserCategoryType']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Retrieves full list of custom user categories. Does not include global categories.
         * @summary Get Categories
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getCategories(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<GetCategoriesResponse>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getCategories(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserCategoriesApi.getCategories']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Retrieves details of a specific category. User can only access global categories or their own categories.
         * @summary Get Category
         * @param {string} userId 
         * @param {number} categoryId Category ID
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getUserCategory(userId: string, categoryId: number, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<CategoryIdentifiableCategoryType>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getUserCategory(userId, categoryId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserCategoriesApi.getUserCategory']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Retrieves all category types accessible to the user. Includes both global types and user-specific types.
         * @summary Get Category Types
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async getUserCategoryTypes(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<CategoryMetadataLookupTables>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.getUserCategoryTypes(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserCategoriesApi.getUserCategoryTypes']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Creates a new user-specific category. Category name must be unique (case-insensitive) across global and user categories. Users are limited to 100 custom categories.
         * @summary Create Category
         * @param {string} userId 
         * @param {CreateCategoryRequest} createCategoryRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async postUserCategory(userId: string, createCategoryRequest: CreateCategoryRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<IdentifiableCategoryIdentifiableCategoryType>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.postUserCategory(userId, createCategoryRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserCategoriesApi.postUserCategory']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Creates a new user-specific category type. Type name must be unique across global and user types. Users are limited to 20 custom types.
         * @summary Create Category Type
         * @param {string} userId 
         * @param {CreateCategoryTypeRequest} createCategoryTypeRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async postUserCategoryType(userId: string, createCategoryTypeRequest: CreateCategoryTypeRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<CategoryType>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.postUserCategoryType(userId, createCategoryTypeRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserCategoriesApi.postUserCategoryType']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Updates an existing user-specific category. Cannot update global or system categories. Category name must remain unique if changed.
         * @summary Update Category
         * @param {string} userId 
         * @param {number} categoryId Category ID
         * @param {CreateCategoryRequest} createCategoryRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async putUserCategory(userId: string, categoryId: number, createCategoryRequest: CreateCategoryRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<CategoryIdentifiableCategoryType>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.putUserCategory(userId, categoryId, createCategoryRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserCategoriesApi.putUserCategory']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Updates an existing user-specific category type. Cannot update global types.
         * @summary Update Category Type
         * @param {string} userId 
         * @param {number} typeId Category type ID
         * @param {CreateCategoryTypeRequest} createCategoryTypeRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async putUserCategoryType(userId: string, typeId: number, createCategoryTypeRequest: CreateCategoryTypeRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<CategoryType2>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.putUserCategoryType(userId, typeId, createCategoryTypeRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UserCategoriesApi.putUserCategoryType']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * UserCategoriesApi - factory interface
 * @export
 */
export const UserCategoriesApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = UserCategoriesApiFp(configuration)
    return {
        /**
         * Deletes a user-specific category. Cannot delete global, system categories, or categories with transaction dependencies.
         * @summary Delete Category
         * @param {string} userId 
         * @param {number} categoryId Category ID
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteUserCategory(userId: string, categoryId: number, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.deleteUserCategory(userId, categoryId, options).then((request) => request(axios, basePath));
        },
        /**
         * Deletes a user-specific category type. Cannot delete global types or types with category dependencies.
         * @summary Delete Category Type
         * @param {string} userId 
         * @param {number} typeId Category type ID
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteUserCategoryType(userId: string, typeId: number, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.deleteUserCategoryType(userId, typeId, options).then((request) => request(axios, basePath));
        },
        /**
         * Retrieves full list of custom user categories. Does not include global categories.
         * @summary Get Categories
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getCategories(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetCategoriesResponse> {
            return localVarFp.getCategories(userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Retrieves details of a specific category. User can only access global categories or their own categories.
         * @summary Get Category
         * @param {string} userId 
         * @param {number} categoryId Category ID
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserCategory(userId: string, categoryId: number, options?: RawAxiosRequestConfig): AxiosPromise<CategoryIdentifiableCategoryType> {
            return localVarFp.getUserCategory(userId, categoryId, options).then((request) => request(axios, basePath));
        },
        /**
         * Retrieves all category types accessible to the user. Includes both global types and user-specific types.
         * @summary Get Category Types
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        getUserCategoryTypes(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<CategoryMetadataLookupTables> {
            return localVarFp.getUserCategoryTypes(userId, options).then((request) => request(axios, basePath));
        },
        /**
         * Creates a new user-specific category. Category name must be unique (case-insensitive) across global and user categories. Users are limited to 100 custom categories.
         * @summary Create Category
         * @param {string} userId 
         * @param {CreateCategoryRequest} createCategoryRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postUserCategory(userId: string, createCategoryRequest: CreateCategoryRequest, options?: RawAxiosRequestConfig): AxiosPromise<IdentifiableCategoryIdentifiableCategoryType> {
            return localVarFp.postUserCategory(userId, createCategoryRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Creates a new user-specific category type. Type name must be unique across global and user types. Users are limited to 20 custom types.
         * @summary Create Category Type
         * @param {string} userId 
         * @param {CreateCategoryTypeRequest} createCategoryTypeRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postUserCategoryType(userId: string, createCategoryTypeRequest: CreateCategoryTypeRequest, options?: RawAxiosRequestConfig): AxiosPromise<CategoryType> {
            return localVarFp.postUserCategoryType(userId, createCategoryTypeRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Updates an existing user-specific category. Cannot update global or system categories. Category name must remain unique if changed.
         * @summary Update Category
         * @param {string} userId 
         * @param {number} categoryId Category ID
         * @param {CreateCategoryRequest} createCategoryRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        putUserCategory(userId: string, categoryId: number, createCategoryRequest: CreateCategoryRequest, options?: RawAxiosRequestConfig): AxiosPromise<CategoryIdentifiableCategoryType> {
            return localVarFp.putUserCategory(userId, categoryId, createCategoryRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Updates an existing user-specific category type. Cannot update global types.
         * @summary Update Category Type
         * @param {string} userId 
         * @param {number} typeId Category type ID
         * @param {CreateCategoryTypeRequest} createCategoryTypeRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        putUserCategoryType(userId: string, typeId: number, createCategoryTypeRequest: CreateCategoryTypeRequest, options?: RawAxiosRequestConfig): AxiosPromise<CategoryType2> {
            return localVarFp.putUserCategoryType(userId, typeId, createCategoryTypeRequest, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * UserCategoriesApi - interface
 * @export
 * @interface UserCategoriesApi
 */
export interface UserCategoriesApiInterface {
    /**
     * Deletes a user-specific category. Cannot delete global, system categories, or categories with transaction dependencies.
     * @summary Delete Category
     * @param {string} userId 
     * @param {number} categoryId Category ID
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApiInterface
     */
    deleteUserCategory(userId: string, categoryId: number, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Deletes a user-specific category type. Cannot delete global types or types with category dependencies.
     * @summary Delete Category Type
     * @param {string} userId 
     * @param {number} typeId Category type ID
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApiInterface
     */
    deleteUserCategoryType(userId: string, typeId: number, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Retrieves full list of custom user categories. Does not include global categories.
     * @summary Get Categories
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApiInterface
     */
    getCategories(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<GetCategoriesResponse>;

    /**
     * Retrieves details of a specific category. User can only access global categories or their own categories.
     * @summary Get Category
     * @param {string} userId 
     * @param {number} categoryId Category ID
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApiInterface
     */
    getUserCategory(userId: string, categoryId: number, options?: RawAxiosRequestConfig): AxiosPromise<CategoryIdentifiableCategoryType>;

    /**
     * Retrieves all category types accessible to the user. Includes both global types and user-specific types.
     * @summary Get Category Types
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApiInterface
     */
    getUserCategoryTypes(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<CategoryMetadataLookupTables>;

    /**
     * Creates a new user-specific category. Category name must be unique (case-insensitive) across global and user categories. Users are limited to 100 custom categories.
     * @summary Create Category
     * @param {string} userId 
     * @param {CreateCategoryRequest} createCategoryRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApiInterface
     */
    postUserCategory(userId: string, createCategoryRequest: CreateCategoryRequest, options?: RawAxiosRequestConfig): AxiosPromise<IdentifiableCategoryIdentifiableCategoryType>;

    /**
     * Creates a new user-specific category type. Type name must be unique across global and user types. Users are limited to 20 custom types.
     * @summary Create Category Type
     * @param {string} userId 
     * @param {CreateCategoryTypeRequest} createCategoryTypeRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApiInterface
     */
    postUserCategoryType(userId: string, createCategoryTypeRequest: CreateCategoryTypeRequest, options?: RawAxiosRequestConfig): AxiosPromise<CategoryType>;

    /**
     * Updates an existing user-specific category. Cannot update global or system categories. Category name must remain unique if changed.
     * @summary Update Category
     * @param {string} userId 
     * @param {number} categoryId Category ID
     * @param {CreateCategoryRequest} createCategoryRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApiInterface
     */
    putUserCategory(userId: string, categoryId: number, createCategoryRequest: CreateCategoryRequest, options?: RawAxiosRequestConfig): AxiosPromise<CategoryIdentifiableCategoryType>;

    /**
     * Updates an existing user-specific category type. Cannot update global types.
     * @summary Update Category Type
     * @param {string} userId 
     * @param {number} typeId Category type ID
     * @param {CreateCategoryTypeRequest} createCategoryTypeRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApiInterface
     */
    putUserCategoryType(userId: string, typeId: number, createCategoryTypeRequest: CreateCategoryTypeRequest, options?: RawAxiosRequestConfig): AxiosPromise<CategoryType2>;

}

/**
 * UserCategoriesApi - object-oriented interface
 * @export
 * @class UserCategoriesApi
 * @extends {BaseAPI}
 */
export class UserCategoriesApi extends BaseAPI implements UserCategoriesApiInterface {
    /**
     * Deletes a user-specific category. Cannot delete global, system categories, or categories with transaction dependencies.
     * @summary Delete Category
     * @param {string} userId 
     * @param {number} categoryId Category ID
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApi
     */
    public deleteUserCategory(userId: string, categoryId: number, options?: RawAxiosRequestConfig) {
        return UserCategoriesApiFp(this.configuration).deleteUserCategory(userId, categoryId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Deletes a user-specific category type. Cannot delete global types or types with category dependencies.
     * @summary Delete Category Type
     * @param {string} userId 
     * @param {number} typeId Category type ID
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApi
     */
    public deleteUserCategoryType(userId: string, typeId: number, options?: RawAxiosRequestConfig) {
        return UserCategoriesApiFp(this.configuration).deleteUserCategoryType(userId, typeId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Retrieves full list of custom user categories. Does not include global categories.
     * @summary Get Categories
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApi
     */
    public getCategories(userId: string, options?: RawAxiosRequestConfig) {
        return UserCategoriesApiFp(this.configuration).getCategories(userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Retrieves details of a specific category. User can only access global categories or their own categories.
     * @summary Get Category
     * @param {string} userId 
     * @param {number} categoryId Category ID
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApi
     */
    public getUserCategory(userId: string, categoryId: number, options?: RawAxiosRequestConfig) {
        return UserCategoriesApiFp(this.configuration).getUserCategory(userId, categoryId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Retrieves all category types accessible to the user. Includes both global types and user-specific types.
     * @summary Get Category Types
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApi
     */
    public getUserCategoryTypes(userId: string, options?: RawAxiosRequestConfig) {
        return UserCategoriesApiFp(this.configuration).getUserCategoryTypes(userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Creates a new user-specific category. Category name must be unique (case-insensitive) across global and user categories. Users are limited to 100 custom categories.
     * @summary Create Category
     * @param {string} userId 
     * @param {CreateCategoryRequest} createCategoryRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApi
     */
    public postUserCategory(userId: string, createCategoryRequest: CreateCategoryRequest, options?: RawAxiosRequestConfig) {
        return UserCategoriesApiFp(this.configuration).postUserCategory(userId, createCategoryRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Creates a new user-specific category type. Type name must be unique across global and user types. Users are limited to 20 custom types.
     * @summary Create Category Type
     * @param {string} userId 
     * @param {CreateCategoryTypeRequest} createCategoryTypeRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApi
     */
    public postUserCategoryType(userId: string, createCategoryTypeRequest: CreateCategoryTypeRequest, options?: RawAxiosRequestConfig) {
        return UserCategoriesApiFp(this.configuration).postUserCategoryType(userId, createCategoryTypeRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Updates an existing user-specific category. Cannot update global or system categories. Category name must remain unique if changed.
     * @summary Update Category
     * @param {string} userId 
     * @param {number} categoryId Category ID
     * @param {CreateCategoryRequest} createCategoryRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApi
     */
    public putUserCategory(userId: string, categoryId: number, createCategoryRequest: CreateCategoryRequest, options?: RawAxiosRequestConfig) {
        return UserCategoriesApiFp(this.configuration).putUserCategory(userId, categoryId, createCategoryRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Updates an existing user-specific category type. Cannot update global types.
     * @summary Update Category Type
     * @param {string} userId 
     * @param {number} typeId Category type ID
     * @param {CreateCategoryTypeRequest} createCategoryTypeRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UserCategoriesApi
     */
    public putUserCategoryType(userId: string, typeId: number, createCategoryTypeRequest: CreateCategoryTypeRequest, options?: RawAxiosRequestConfig) {
        return UserCategoriesApiFp(this.configuration).putUserCategoryType(userId, typeId, createCategoryTypeRequest, options).then((request) => request(this.axios, this.basePath));
    }
}



/**
 * UsersApi - axios parameter creator
 * @export
 */
export const UsersApiAxiosParamCreator = function (configuration?: Configuration) {
    return {
        /**
         * Deletes the authenticated user\'s account.
         * @summary Delete User
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteUser: async (userId: string, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('deleteUser', 'userId', userId)
            const localVarPath = `/api/users/{user_id}`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'DELETE', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;


    
            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * 
         * @param {string} userId 
         * @param {SetAiFeaturesRequest} setAiFeaturesRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postAiFeatures: async (userId: string, setAiFeaturesRequest: SetAiFeaturesRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('postAiFeatures', 'userId', userId)
            // verify required parameter 'setAiFeaturesRequest' is not null or undefined
            assertParamExists('postAiFeatures', 'setAiFeaturesRequest', setAiFeaturesRequest)
            const localVarPath = `/api/users/{user_id}/ai-features`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(setAiFeaturesRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * 
         * @param {string} userId 
         * @param {SetBaseAssetRequest} setBaseAssetRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postBaseAsset: async (userId: string, setBaseAssetRequest: SetBaseAssetRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('postBaseAsset', 'userId', userId)
            // verify required parameter 'setBaseAssetRequest' is not null or undefined
            assertParamExists('postBaseAsset', 'setBaseAssetRequest', setBaseAssetRequest)
            const localVarPath = `/api/users/{user_id}/base-asset`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(setBaseAssetRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * 
         * @param {string} userId 
         * @param {SetOnboardingVersionRequest} setOnboardingVersionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postOnboarding: async (userId: string, setOnboardingVersionRequest: SetOnboardingVersionRequest, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'userId' is not null or undefined
            assertParamExists('postOnboarding', 'userId', userId)
            // verify required parameter 'setOnboardingVersionRequest' is not null or undefined
            assertParamExists('postOnboarding', 'setOnboardingVersionRequest', setOnboardingVersionRequest)
            const localVarPath = `/api/users/{user_id}/onboarding`
                .replace(`{${"user_id"}}`, encodeURIComponent(String(userId)));
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(setOnboardingVersionRequest, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
        /**
         * Creates a new user account with the provided username and password.
         * @summary Register a new user
         * @param {AddUser} addUser 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postUser: async (addUser: AddUser, options: RawAxiosRequestConfig = {}): Promise<RequestArgs> => {
            // verify required parameter 'addUser' is not null or undefined
            assertParamExists('postUser', 'addUser', addUser)
            const localVarPath = `/api/users`;
            // use dummy base URL string because the URL constructor only accepts absolute URLs.
            const localVarUrlObj = new URL(localVarPath, DUMMY_BASE_URL);
            let baseOptions;
            if (configuration) {
                baseOptions = configuration.baseOptions;
            }

            const localVarRequestOptions = { method: 'POST', ...baseOptions, ...options};
            const localVarHeaderParameter = {} as any;
            const localVarQueryParameter = {} as any;


    
            localVarHeaderParameter['Content-Type'] = 'application/json';

            setSearchParams(localVarUrlObj, localVarQueryParameter);
            let headersFromBaseOptions = baseOptions && baseOptions.headers ? baseOptions.headers : {};
            localVarRequestOptions.headers = {...localVarHeaderParameter, ...headersFromBaseOptions, ...options.headers};
            localVarRequestOptions.data = serializeDataIfNeeded(addUser, localVarRequestOptions, configuration)

            return {
                url: toPathString(localVarUrlObj),
                options: localVarRequestOptions,
            };
        },
    }
};

/**
 * UsersApi - functional programming interface
 * @export
 */
export const UsersApiFp = function(configuration?: Configuration) {
    const localVarAxiosParamCreator = UsersApiAxiosParamCreator(configuration)
    return {
        /**
         * Deletes the authenticated user\'s account.
         * @summary Delete User
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async deleteUser(userId: string, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.deleteUser(userId, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UsersApi.deleteUser']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * 
         * @param {string} userId 
         * @param {SetAiFeaturesRequest} setAiFeaturesRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async postAiFeatures(userId: string, setAiFeaturesRequest: SetAiFeaturesRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.postAiFeatures(userId, setAiFeaturesRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UsersApi.postAiFeatures']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * 
         * @param {string} userId 
         * @param {SetBaseAssetRequest} setBaseAssetRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async postBaseAsset(userId: string, setBaseAssetRequest: SetBaseAssetRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.postBaseAsset(userId, setBaseAssetRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UsersApi.postBaseAsset']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * 
         * @param {string} userId 
         * @param {SetOnboardingVersionRequest} setOnboardingVersionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async postOnboarding(userId: string, setOnboardingVersionRequest: SetOnboardingVersionRequest, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<void>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.postOnboarding(userId, setOnboardingVersionRequest, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UsersApi.postOnboarding']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
        /**
         * Creates a new user account with the provided username and password.
         * @summary Register a new user
         * @param {AddUser} addUser 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        async postUser(addUser: AddUser, options?: RawAxiosRequestConfig): Promise<(axios?: AxiosInstance, basePath?: string) => AxiosPromise<RegisteredUser>> {
            const localVarAxiosArgs = await localVarAxiosParamCreator.postUser(addUser, options);
            const localVarOperationServerIndex = configuration?.serverIndex ?? 0;
            const localVarOperationServerBasePath = operationServerMap['UsersApi.postUser']?.[localVarOperationServerIndex]?.url;
            return (axios, basePath) => createRequestFunction(localVarAxiosArgs, globalAxios, BASE_PATH, configuration)(axios, localVarOperationServerBasePath || basePath);
        },
    }
};

/**
 * UsersApi - factory interface
 * @export
 */
export const UsersApiFactory = function (configuration?: Configuration, basePath?: string, axios?: AxiosInstance) {
    const localVarFp = UsersApiFp(configuration)
    return {
        /**
         * Deletes the authenticated user\'s account.
         * @summary Delete User
         * @param {string} userId 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        deleteUser(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.deleteUser(userId, options).then((request) => request(axios, basePath));
        },
        /**
         * 
         * @param {string} userId 
         * @param {SetAiFeaturesRequest} setAiFeaturesRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postAiFeatures(userId: string, setAiFeaturesRequest: SetAiFeaturesRequest, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.postAiFeatures(userId, setAiFeaturesRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * 
         * @param {string} userId 
         * @param {SetBaseAssetRequest} setBaseAssetRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postBaseAsset(userId: string, setBaseAssetRequest: SetBaseAssetRequest, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.postBaseAsset(userId, setBaseAssetRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * 
         * @param {string} userId 
         * @param {SetOnboardingVersionRequest} setOnboardingVersionRequest 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postOnboarding(userId: string, setOnboardingVersionRequest: SetOnboardingVersionRequest, options?: RawAxiosRequestConfig): AxiosPromise<void> {
            return localVarFp.postOnboarding(userId, setOnboardingVersionRequest, options).then((request) => request(axios, basePath));
        },
        /**
         * Creates a new user account with the provided username and password.
         * @summary Register a new user
         * @param {AddUser} addUser 
         * @param {*} [options] Override http request option.
         * @throws {RequiredError}
         */
        postUser(addUser: AddUser, options?: RawAxiosRequestConfig): AxiosPromise<RegisteredUser> {
            return localVarFp.postUser(addUser, options).then((request) => request(axios, basePath));
        },
    };
};

/**
 * UsersApi - interface
 * @export
 * @interface UsersApi
 */
export interface UsersApiInterface {
    /**
     * Deletes the authenticated user\'s account.
     * @summary Delete User
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UsersApiInterface
     */
    deleteUser(userId: string, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * 
     * @param {string} userId 
     * @param {SetAiFeaturesRequest} setAiFeaturesRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UsersApiInterface
     */
    postAiFeatures(userId: string, setAiFeaturesRequest: SetAiFeaturesRequest, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * 
     * @param {string} userId 
     * @param {SetBaseAssetRequest} setBaseAssetRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UsersApiInterface
     */
    postBaseAsset(userId: string, setBaseAssetRequest: SetBaseAssetRequest, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * 
     * @param {string} userId 
     * @param {SetOnboardingVersionRequest} setOnboardingVersionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UsersApiInterface
     */
    postOnboarding(userId: string, setOnboardingVersionRequest: SetOnboardingVersionRequest, options?: RawAxiosRequestConfig): AxiosPromise<void>;

    /**
     * Creates a new user account with the provided username and password.
     * @summary Register a new user
     * @param {AddUser} addUser 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UsersApiInterface
     */
    postUser(addUser: AddUser, options?: RawAxiosRequestConfig): AxiosPromise<RegisteredUser>;

}

/**
 * UsersApi - object-oriented interface
 * @export
 * @class UsersApi
 * @extends {BaseAPI}
 */
export class UsersApi extends BaseAPI implements UsersApiInterface {
    /**
     * Deletes the authenticated user\'s account.
     * @summary Delete User
     * @param {string} userId 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UsersApi
     */
    public deleteUser(userId: string, options?: RawAxiosRequestConfig) {
        return UsersApiFp(this.configuration).deleteUser(userId, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * 
     * @param {string} userId 
     * @param {SetAiFeaturesRequest} setAiFeaturesRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UsersApi
     */
    public postAiFeatures(userId: string, setAiFeaturesRequest: SetAiFeaturesRequest, options?: RawAxiosRequestConfig) {
        return UsersApiFp(this.configuration).postAiFeatures(userId, setAiFeaturesRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * 
     * @param {string} userId 
     * @param {SetBaseAssetRequest} setBaseAssetRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UsersApi
     */
    public postBaseAsset(userId: string, setBaseAssetRequest: SetBaseAssetRequest, options?: RawAxiosRequestConfig) {
        return UsersApiFp(this.configuration).postBaseAsset(userId, setBaseAssetRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * 
     * @param {string} userId 
     * @param {SetOnboardingVersionRequest} setOnboardingVersionRequest 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UsersApi
     */
    public postOnboarding(userId: string, setOnboardingVersionRequest: SetOnboardingVersionRequest, options?: RawAxiosRequestConfig) {
        return UsersApiFp(this.configuration).postOnboarding(userId, setOnboardingVersionRequest, options).then((request) => request(this.axios, this.basePath));
    }

    /**
     * Creates a new user account with the provided username and password.
     * @summary Register a new user
     * @param {AddUser} addUser 
     * @param {*} [options] Override http request option.
     * @throws {RequiredError}
     * @memberof UsersApi
     */
    public postUser(addUser: AddUser, options?: RawAxiosRequestConfig) {
        return UsersApiFp(this.configuration).postUser(addUser, options).then((request) => request(this.axios, this.basePath));
    }
}



