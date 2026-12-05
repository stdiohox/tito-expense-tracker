/*
 * The finance coach's free guides, read inside the app (the Guide screen). Each page is an image
 * shipped with the app, so the guides open offline and nothing is downloaded. Made from the coach's
 * PDFs: every page rendered as a JPEG about 1,100 to 1,250 pixels wide, sharp enough to zoom into.
 */

export type Guide = {
  id: 'stocks' | 'cocoa';
  title: string;
  /** One line on what it covers. */
  blurb: string;
  author: string;
  /** Width ÷ height of every page. */
  aspect: number;
  cover: number;
  pages: readonly number[];
};

export const GUIDES: readonly Guide[] = [
  {
    id: 'stocks',
    title: 'How to generate monthly cash flow from stocks',
    blurb: 'What a stock really is, the two ways it pays you, risk, crashes and a long-term plan.',
    author: 'Oreolorun Titobioluwa',
    aspect: 1240 / 1755,
    cover: require('../../assets/guides/stocks-cover.jpg'),
    pages: [
      require('../../assets/guides/stocks/p01.jpg'),
      require('../../assets/guides/stocks/p02.jpg'),
      require('../../assets/guides/stocks/p03.jpg'),
      require('../../assets/guides/stocks/p04.jpg'),
      require('../../assets/guides/stocks/p05.jpg'),
      require('../../assets/guides/stocks/p06.jpg'),
      require('../../assets/guides/stocks/p07.jpg'),
      require('../../assets/guides/stocks/p08.jpg'),
      require('../../assets/guides/stocks/p09.jpg'),
      require('../../assets/guides/stocks/p10.jpg'),
      require('../../assets/guides/stocks/p11.jpg'),
      require('../../assets/guides/stocks/p12.jpg'),
      require('../../assets/guides/stocks/p13.jpg'),
      require('../../assets/guides/stocks/p14.jpg'),
      require('../../assets/guides/stocks/p15.jpg'),
    ],
  },
  {
    id: 'cocoa',
    title: 'How to start a cocoa business as a beginner',
    blurb: 'Nigeria’s cocoa industry, choosing a business model, starting a farm and a full business plan.',
    author: 'Oreolorun Titobioluwa',
    aspect: 1080 / 1350,
    cover: require('../../assets/guides/cocoa-cover.jpg'),
    pages: [
      require('../../assets/guides/cocoa/p01.jpg'),
      require('../../assets/guides/cocoa/p02.jpg'),
      require('../../assets/guides/cocoa/p03.jpg'),
      require('../../assets/guides/cocoa/p04.jpg'),
      require('../../assets/guides/cocoa/p05.jpg'),
      require('../../assets/guides/cocoa/p06.jpg'),
      require('../../assets/guides/cocoa/p07.jpg'),
      require('../../assets/guides/cocoa/p08.jpg'),
      require('../../assets/guides/cocoa/p09.jpg'),
      require('../../assets/guides/cocoa/p10.jpg'),
      require('../../assets/guides/cocoa/p11.jpg'),
      require('../../assets/guides/cocoa/p12.jpg'),
      require('../../assets/guides/cocoa/p13.jpg'),
      require('../../assets/guides/cocoa/p14.jpg'),
      require('../../assets/guides/cocoa/p15.jpg'),
      require('../../assets/guides/cocoa/p16.jpg'),
      require('../../assets/guides/cocoa/p17.jpg'),
      require('../../assets/guides/cocoa/p18.jpg'),
      require('../../assets/guides/cocoa/p19.jpg'),
      require('../../assets/guides/cocoa/p20.jpg'),
      require('../../assets/guides/cocoa/p21.jpg'),
      require('../../assets/guides/cocoa/p22.jpg'),
      require('../../assets/guides/cocoa/p23.jpg'),
      require('../../assets/guides/cocoa/p24.jpg'),
      require('../../assets/guides/cocoa/p25.jpg'),
    ],
  },
];

export function guideById(id: string | undefined): Guide | undefined {
  return GUIDES.find((g) => g.id === id);
}
