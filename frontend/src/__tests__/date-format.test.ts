import { describe, expect, it } from 'vitest';
import { formatDateTime, isoToUkDate, todayIso, ukDateToIso } from '../lib/date-format';

describe('date-format', () => {
  it('converts dd/mm/yyyy to an ISO date', () => {
    expect(ukDateToIso('14/03/1996')).toBe('1996-03-14');
    expect(ukDateToIso(' 01/09/2023 ')).toBe('2023-09-01');
  });
  it('accepts a leap day only in a leap year', () => {
    expect(ukDateToIso('29/02/2024')).toBe('2024-02-29');
    expect(ukDateToIso('29/02/2023')).toBeNull();
  });
  it.each(['31/02/1996', '1/1/2000', '1996-03-14', '', 'abc', '00/01/2000', '10/13/2000'])('rejects %j', (value) => {
    expect(ukDateToIso(value)).toBeNull();
  });
  it('formats an ISO date as dd/mm/yyyy', () => {
    expect(isoToUkDate('1996-03-14')).toBe('14/03/1996');
    expect(isoToUkDate('nonsense')).toBe('');
  });
  it('returns today as an ISO date', () => {
    expect(todayIso(new Date('2026-12-15T10:42:00Z'))).toBe('2026-12-15');
  });
  it('formats a timestamp for display', () => {
    expect(formatDateTime('2026-12-15T10:42:00Z')).toMatch(/^15 December 2026, \d{2}:\d{2}$/);
    expect(formatDateTime('not a date')).toBe('');
  });
});
