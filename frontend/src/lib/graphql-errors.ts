import type { ApolloError } from '@apollo/client';

export interface FieldError {
  field: string;
  message: string;
}

export interface ErrorInfo {
  code: string;
  message: string;
  correlationId: string | null;
  fieldErrors: FieldError[];
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

/** Reads the BFF error extensions (code, correlationId, fieldErrors) from an Apollo error. */
export function readError(error: unknown): ErrorInfo {
  const apollo = error as Partial<ApolloError> | undefined;
  const first = apollo?.graphQLErrors?.[0];
  const ext: Record<string, unknown> = isRecord(first?.extensions) ? first.extensions : {};
  const rawFields = Array.isArray(ext.fieldErrors) ? (ext.fieldErrors as unknown[]) : [];
  const fieldErrors: FieldError[] = [];
  for (const f of rawFields) {
    if (isRecord(f) && typeof f.field === 'string' && typeof f.message === 'string') {
      fieldErrors.push({ field: f.field, message: f.message });
    }
  }
  return {
    code: typeof ext.code === 'string' ? ext.code : 'NETWORK_ERROR',
    message: first?.message ?? apollo?.message ?? '',
    correlationId: typeof ext.correlationId === 'string' ? ext.correlationId : null,
    fieldErrors,
  };
}
