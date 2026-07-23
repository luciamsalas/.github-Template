import { formatOptionShort, messages } from '../supabase/functions/_shared/messages';

describe('formatOptionShort', () => {
  it('formats a single day', () => {
    expect(formatOptionShort('2026-08-14', '2026-08-14')).toBe('14 ago');
  });

  it('formats a same-month range compactly', () => {
    expect(formatOptionShort('2026-08-14', '2026-08-16')).toBe('14–16 ago');
  });

  it('formats a cross-month range', () => {
    expect(formatOptionShort('2026-08-30', '2026-09-02')).toBe('30 ago – 2 sept');
  });
});

describe('notification messages', () => {
  it('builds the confirmed message', () => {
    const copy = messages.confirmed('🏕️', 'Camping', '14–16 ago');
    expect(copy.title).toBe('¡Plan confirmado! 🎉');
    expect(copy.body).toBe('🏕️ Camping: 14–16 ago');
  });

  it('builds the reminder message', () => {
    expect(messages.reminder('Camping').body).toBe('Aún no has votado en "Camping".');
  });
});
