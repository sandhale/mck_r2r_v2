import { describe, expect, it } from 'vitest';
import { GRAPHQL_URL, clearSession, deriveWsUrl, getToken, onSessionCleared, setToken } from '../lib/apollo-client';

describe('apollo-client', () => {
  it('defaults to the relative /graphql endpoint', () => {
    expect(GRAPHQL_URL).toBe('/graphql');
  });

  it('derives the WebSocket URL from the page origin', () => {
    expect(deriveWsUrl('/graphql', { protocol: 'http:', host: 'app.example.test:5173' })).toBe('ws://app.example.test:5173/graphql');
    expect(deriveWsUrl('/graphql', { protocol: 'https:', host: 'app.example.com' })).toBe('wss://app.example.com/graphql');
  });

  it('swaps the scheme of an absolute URL', () => {
    expect(deriveWsUrl('https://bff.example.com/graphql')).toBe('wss://bff.example.com/graphql');
    expect(deriveWsUrl('http://bff.example.com/graphql')).toBe('ws://bff.example.com/graphql');
  });

  it('keeps the token in memory and sessionStorage and notifies on clear', () => {
    let cleared = 0;
    const off = onSessionCleared(() => (cleared += 1));
    setToken('abc');
    expect(getToken()).toBe('abc');
    expect(sessionStorage.getItem('r2r.session.token')).toBe('abc');
    clearSession();
    expect(getToken()).toBeNull();
    expect(sessionStorage.getItem('r2r.session.token')).toBeNull();
    expect(cleared).toBe(1);
    off();
  });
});
