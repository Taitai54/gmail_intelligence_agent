import { GMAIL_SCOPES } from '@/lib/gmail-config';

describe('smoke', () => {
  it('loads app config (Gmail scopes defined)', () => {
    expect(GMAIL_SCOPES).toBeDefined();
    expect(Array.isArray(GMAIL_SCOPES)).toBe(true);
    expect(GMAIL_SCOPES.length).toBeGreaterThan(0);
    expect(GMAIL_SCOPES[0]).toContain('gmail');
  });
});
