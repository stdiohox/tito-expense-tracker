/**
 * Investment apps the Invest tab points to. `referral` is Pockitly's own referral link for each; until
 * it is set, the app's public website is opened instead. Links are fixed here (never taken from the
 * server or a page) and must be https.
 */
export type Partner = {
  id: 'bamboo' | 'robinhood';
  name: string;
  /** The market it is shown with on the Invest tab. */
  market: 'NG' | 'US';
  /** One line on what you can do there. */
  blurb: string;
  /** Who can open an account, when that is limited. */
  note?: string;
  /** Pockitly's referral link. Empty until we have it: then `website` is used. */
  referral: string;
  website: string;
};

export const PARTNERS: readonly Partner[] = [
  {
    id: 'bamboo',
    name: 'Bamboo',
    market: 'NG',
    blurb: 'Buy Nigerian and US stocks from your phone, from small amounts.',
    referral: '', // TODO: Pockitly's Bamboo referral link
    website: 'https://investbamboo.com',
  },
  {
    id: 'robinhood',
    name: 'Robinhood',
    market: 'US',
    blurb: 'Buy US stocks and funds with no commission.',
    note: 'For people who live in the US.',
    referral: '', // TODO: Pockitly's Robinhood referral link
    website: 'https://robinhood.com',
  },
];

/** The partner shown with a market on the Invest tab. */
export function partnerFor(market: 'NG' | 'US'): Partner | undefined {
  return PARTNERS.find((p) => p.market === market);
}

/** The link to open for a partner: the referral link when set, else the website. Only https is allowed. */
export function partnerLink(p: Partner): string | null {
  const url = p.referral.trim() || p.website;
  return /^https:\/\/[^\s]+$/.test(url) ? url : null;
}
