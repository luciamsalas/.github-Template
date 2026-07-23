import { buildIcs, googleCalendarUrl, type IcsEvent } from '@/lib/ics';

const base: IcsEvent = {
  uid: 'event-123',
  title: 'Camping',
  startDate: '2026-08-14',
  endDate: '2026-08-16',
  createdAt: new Date('2026-08-01T12:00:00Z'),
};

describe('buildIcs', () => {
  it('emits an all-day VEVENT with an exclusive end date', () => {
    const ics = buildIcs(base);
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('DTSTART;VALUE=DATE:20260814');
    // 16 Aug inclusive -> DTEND 17 Aug (exclusive)
    expect(ics).toContain('DTEND;VALUE=DATE:20260817');
    expect(ics).toContain('SUMMARY:Camping');
    expect(ics).toContain('UID:event-123');
    expect(ics.endsWith('END:VCALENDAR')).toBe(true);
  });

  it('handles a single-day event (end = start + 1)', () => {
    const ics = buildIcs({ ...base, startDate: '2026-08-14', endDate: '2026-08-14' });
    expect(ics).toContain('DTSTART;VALUE=DATE:20260814');
    expect(ics).toContain('DTEND;VALUE=DATE:20260815');
  });

  it('rolls over month boundaries when adding the exclusive day', () => {
    const ics = buildIcs({ ...base, startDate: '2026-08-31', endDate: '2026-08-31' });
    expect(ics).toContain('DTEND;VALUE=DATE:20260901');
  });

  it('escapes special characters and includes description', () => {
    const ics = buildIcs({ ...base, description: 'Bring tent; snacks, please' });
    expect(ics).toContain('DESCRIPTION:Bring tent\\; snacks\\, please');
  });

  it('uses CRLF line endings', () => {
    expect(buildIcs(base)).toContain('\r\n');
  });
});

describe('googleCalendarUrl', () => {
  it('builds a template link with an exclusive end date', () => {
    const url = googleCalendarUrl(base);
    expect(url).toContain('action=TEMPLATE');
    expect(url).toContain('text=Camping');
    expect(url).toContain('dates=20260814%2F20260817');
  });
});
