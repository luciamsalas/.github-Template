import { enumerateDays, formatDateOption } from '@/lib/dates';

describe('enumerateDays', () => {
  it('returns a single day for equal start/end', () => {
    expect(enumerateDays('2026-08-14', '2026-08-14')).toEqual(['2026-08-14']);
  });

  it('enumerates an inclusive range', () => {
    expect(enumerateDays('2026-08-14', '2026-08-16')).toEqual([
      '2026-08-14',
      '2026-08-15',
      '2026-08-16',
    ]);
  });

  it('crosses month boundaries', () => {
    expect(enumerateDays('2026-08-30', '2026-09-01')).toEqual([
      '2026-08-30',
      '2026-08-31',
      '2026-09-01',
    ]);
  });
});

describe('formatDateOption', () => {
  it('formats a single day', () => {
    expect(formatDateOption('2026-08-14', '2026-08-14')).toBe('14 ago 2026');
  });

  it('formats a same-month range', () => {
    expect(formatDateOption('2026-08-14', '2026-08-16')).toBe('14 – 16 ago 2026');
  });
});
