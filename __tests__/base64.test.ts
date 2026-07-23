import { base64ToBytes } from '@/lib/base64';

describe('base64ToBytes', () => {
  it('decodes a simple string', () => {
    // "hola" -> aG9sYQ==
    expect(Array.from(base64ToBytes('aG9sYQ=='))).toEqual([104, 111, 108, 97]);
  });

  it('decodes without padding', () => {
    expect(Array.from(base64ToBytes('aG9sYQ'))).toEqual([104, 111, 108, 97]);
  });

  it('ignores newlines', () => {
    expect(Array.from(base64ToBytes('aG9s\nYQ=='))).toEqual([104, 111, 108, 97]);
  });

  it('handles empty input', () => {
    expect(base64ToBytes('').length).toBe(0);
  });
});
