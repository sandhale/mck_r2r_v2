import { ApolloClient, ApolloLink, HttpLink, InMemoryCache, split } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { onError } from '@apollo/client/link/error';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { getMainDefinition } from '@apollo/client/utilities';
import { createClient } from 'graphql-ws';
import { newCorrelationId } from './correlation';

export const GRAPHQL_URL: string = import.meta.env.VITE_GRAPHQL_URL ?? '/graphql';

/** Derives the WebSocket URL: relative paths use the page origin, absolute URLs swap the scheme. */
export function deriveWsUrl(url: string, loc: Pick<Location, 'protocol' | 'host'> = window.location): string {
  if (/^https?:\/\//i.test(url)) {
    return url.replace(/^http/i, 'ws');
  }
  const scheme = loc.protocol === 'https:' ? 'wss:' : 'ws:';
  const path = url.startsWith('/') ? url : `/${url}`;
  return `${scheme}//${loc.host}${path}`;
}

// ---- session token: memory + sessionStorage -------------------------------------------------
const TOKEN_KEY = 'r2r.session.token';
let memoryToken: string | null = null;
const listeners = new Set<() => void>();

function storage(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  if (memoryToken === null) {
    memoryToken = storage()?.getItem(TOKEN_KEY) ?? null;
  }
  return memoryToken;
}

export function setToken(token: string): void {
  memoryToken = token;
  storage()?.setItem(TOKEN_KEY, token);
}

/** Clears the session token and tells subscribers (the auth context) the session ended. */
export function clearSession(): void {
  memoryToken = null;
  storage()?.removeItem(TOKEN_KEY);
  listeners.forEach((fn) => fn());
}

export function onSessionCleared(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// ---- link chain: auth -> error -> split(ws | http) -------------------------------------------
const authLink = setContext((_op, prev: { headers?: Record<string, string> }) => {
  const token = getToken();
  return {
    headers: {
      ...prev.headers,
      'X-Correlation-ID': newCorrelationId(),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  };
});

const errorLink = onError(({ graphQLErrors, operation }) => {
  const unauthenticated = graphQLErrors?.some((e) => e.extensions?.code === 'UNAUTHENTICATED');
  // A failed login is also UNAUTHENTICATED; the login form reports that itself.
  if (unauthenticated && operation.operationName !== 'Login') {
    clearSession();
    if (window.location.pathname !== '/login') {
      window.location.assign('/login');
    }
  }
});

const httpLink = new HttpLink({ uri: GRAPHQL_URL });

const wsLink = new GraphQLWsLink(
  createClient({
    url: () => deriveWsUrl(GRAPHQL_URL),
    lazy: true,
    retryAttempts: 5,
    connectionParams: () => ({ authorization: getToken() ? `Bearer ${getToken()}` : '' }),
  }),
);

const transport = split(
  ({ query }) => {
    const def = getMainDefinition(query);
    return def.kind === 'OperationDefinition' && def.operation === 'subscription';
  },
  wsLink,
  httpLink,
);

export const apolloClient = new ApolloClient({
  link: ApolloLink.from([authLink, errorLink, transport]),
  cache: new InMemoryCache(),
});
