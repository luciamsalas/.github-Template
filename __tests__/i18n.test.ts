import { t } from '@/i18n';

describe('i18n t()', () => {
  it('returns the Spanish string for a known key', () => {
    expect(t('groups.create')).toBe('Crear grupo');
  });

  it('interpolates params', () => {
    expect(t('events.votedCount', { voted: 3, total: 5 })).toBe('3 de 5 han votado');
  });

  it('replaces repeated placeholders', () => {
    expect(t('export.whatsAppMessage', { emoji: '🏕️', title: 'Camping', dates: '14–16 ago', link: 'x' })).toBe(
      '¡Decidido! 🏕️ Camping: 14–16 ago. Detalles: x',
    );
  });
});
