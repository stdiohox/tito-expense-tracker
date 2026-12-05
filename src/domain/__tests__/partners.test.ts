import { describe, expect, it } from '@jest/globals';

import { PARTNERS, partnerFor, partnerLink, type Partner } from '../partners';

const base: Partner = { id: 'bamboo', name: 'Bamboo', market: 'NG', blurb: '', referral: '', website: 'https://investbamboo.com' };

describe('partnerLink', () => {
  it('uses the referral link when there is one, else the website', () => {
    expect(partnerLink(base)).toBe('https://investbamboo.com');
    expect(partnerLink({ ...base, referral: ' https://investbamboo.com/r/POCKITLY ' })).toBe('https://investbamboo.com/r/POCKITLY');
  });

  it('never opens anything but an https link', () => {
    expect(partnerLink({ ...base, referral: 'http://example.com' })).toBeNull();
    expect(partnerLink({ ...base, referral: 'javascript:alert(1)' })).toBeNull();
    expect(partnerLink({ ...base, website: 'intent://x' })).toBeNull();
  });

  it('has a working link for every partner', () => {
    for (const p of PARTNERS) expect(partnerLink(p)).toMatch(/^https:\/\//);
  });

  it('shows Bamboo with Nigeria and Robinhood with the US', () => {
    expect(partnerFor('NG')?.name).toBe('Bamboo');
    expect(partnerFor('US')?.name).toBe('Robinhood');
  });
});
